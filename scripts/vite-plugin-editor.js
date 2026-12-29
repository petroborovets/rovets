import {Buffer} from 'node:buffer'
import {createHash} from 'node:crypto'
import {execFile} from 'node:child_process'
import {existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {dirname, join, relative} from 'node:path'
import process from 'node:process'
import {promisify} from 'node:util'
import sharp from 'sharp'
import {slugify} from '../src/editor/slugify.js'
import {findGps} from './exif.js'
import {findPostPhotos, isPhoto, PHOTOS_DIR, POSTS_DIR, SITE_PHOTO} from './photo-files.js'
import {
  addPrivatePlaces, findPostRoutes, findRouteProblem, getRouteFile, isRoute, readPrivatePlaces, ROUTES_DIR,
} from './route-files.js'

const ROOT = join(import.meta.dirname, '..')
// Git ignores it
const DELETED_DIR = join(ROOT, '.deleted-posts')
const LANGUAGES = ['en', 'ukr']
const MAX_BODY = 100 * 1024 * 1024
const EXTENSIONS = {jpeg: '.jpeg', png: '.png', webp: '.webp'}

/** An error to show in the editor. */
class EditorError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

const getVersion = text => createHash('sha256').update(text).digest('hex')

/** Every post by id, with its file and content per language. */
function readPosts() {
  const posts = new Map()
  for (const language of LANGUAGES) {
    for (const file of readdirSync(join(POSTS_DIR, language)).filter(name => name.endsWith('.json'))) {
      const text = readFileSync(join(POSTS_DIR, language, file), 'utf8')
      const post = JSON.parse(text)
      posts.set(post.id, {...posts.get(post.id), id: post.id, [language]: {file, version: getVersion(text), post}})
    }
  }
  return posts
}

/** The post to change. It must be as the editor last saw it, so that changes from a code editor don't get lost. */
function findPost(posts, id, versions) {
  const post = posts.get(id)
  if (!post) throw new EditorError(404, 'This post no longer exists.')
  if (LANGUAGES.some(language => post[language]?.version !== versions[language])) {
    throw new EditorError(409, 'The files of this post changed since you opened it. Copy your changes and reload the page.')
  }
  return post
}

/** What `find` finds in the languages of a post. */
const findInPost = (post, find) => LANGUAGES.flatMap(language => post[language] ? find(post[language].post) : [])

/** The route files of a post that no other post uses. */
function findOwnRoutes(post, posts) {
  const others = [...posts.values()].filter(({id}) => id !== post.id)
  const stillUsed = new Set(others.flatMap(other => findInPost(other, findPostRoutes)))
  return [...new Set(findInPost(post, findPostRoutes))].filter(name => !stillUsed.has(name) && isRoute(name))
}

/** Moves files to a folder of their own in .deleted-posts/, which repeats the structure of the project. */
function moveToDeleted(files, name) {
  const time = new Date().toISOString().slice(0, 19).replaceAll(':', '-')
  const folder = join(DELETED_DIR, `${time}-${name}`)
  for (const file of files) {
    const target = join(folder, relative(ROOT, file))
    mkdirSync(dirname(target), {recursive: true})
    renameSync(file, target)
  }
  return relative(ROOT, folder)
}

function savePost({id, slug, versions, files}) {
  const posts = readPosts()
  const existing = id === null ? null : findPost(posts, id, versions)

  for (const language of LANGUAGES) {
    const missing = findPostPhotos(files[language]).find(path => !isPhoto(path))
    if (missing) throw new EditorError(400, `Photo not found: photos/${missing}`)
    const missingRoute = findPostRoutes(files[language]).find(name => !isRoute(name))
    if (missingRoute !== undefined) throw new EditorError(400, `Route not found: ${missingRoute}`)
  }

  const newId = existing ? id : Math.max(0, ...posts.keys()) + 1
  const newVersions = {}
  for (const language of LANGUAGES) {
    const file = existing?.[language].file ?? `${newId}-${slugify(slug) || 'post'}.json`
    const text = JSON.stringify({...files[language], id: newId}, null, 2)
    newVersions[language] = getVersion(text)
    if (newVersions[language] !== existing?.[language].version) writeFileSync(join(POSTS_DIR, language, file), text)
  }

  if (existing) {
    // A route that was replaced, maybe because it showed too much, must not stay in the project
    const used = new Set(LANGUAGES.flatMap(language => findPostRoutes(files[language])))
    const replaced = findOwnRoutes(existing, posts).filter(name => !used.has(name))
    if (replaced.length) moveToDeleted(replaced.map(getRouteFile), 'replaced-routes')
  }
  return {id: newId, versions: newVersions}
}

/**
 * Moves a post, and the photos and routes that nothing else uses, to .deleted-posts/. Copying the content of its folder
 * back restores the post.
 */
function deletePost({id, versions}) {
  const posts = readPosts()
  const post = findPost(posts, id, versions)
  posts.delete(id)

  const stillUsed = new Set([SITE_PHOTO, ...[...posts.values()].flatMap(other => findInPost(other, findPostPhotos))])
  const photos = [...new Set(findInPost(post, findPostPhotos))].filter(path => !stillUsed.has(path) && isPhoto(path))
  const files = [
    // First, so that no post is ever without its photos
    ...LANGUAGES.map(language => join(POSTS_DIR, language, post[language].file)),
    ...photos.map(path => join(PHOTOS_DIR, path)),
    ...findOwnRoutes(post, posts).map(getRouteFile),
  ]
  return {folder: moveToDeleted(files, post.en.file.replace(/\.json$/, ''))}
}

/** Whether a photo still has coordinates, in any format that sharp can read. */
function hasGps({exif, xmp}) {
  const prefix = Buffer.from('Exif\0\0')
  if (exif && findGps(exif.indexOf(prefix) === 0 ? exif : Buffer.concat([prefix, exif]))) return true
  return Boolean(xmp?.includes('GPSLatitude') || xmp?.includes('GPSLongitude'))
}

/**
 * Turns a HEIC photo into a JPEG with the same color profile and metadata, including any GPS coordinates: savePhoto
 * erases those. It uses a tool of macOS, because neither sharp nor most browsers can read HEIC.
 */
async function convertHeic(file, name) {
  if (process.platform !== 'darwin') throw new EditorError(415, `${name}: HEIC photos can be added only on a Mac.`)
  const folder = mkdtempSync(join(tmpdir(), 'rovets-heic-'))
  try {
    const source = join(folder, 'photo.heic')
    const target = join(folder, 'photo.jpeg')
    writeFileSync(source, file)
    await promisify(execFile)('/usr/bin/sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', '90', source, '--out', target])
    const jpeg = readFileSync(target)
    // For an incomplete photo, sips writes a file without an image and reports no error
    await sharp(jpeg).metadata()
    return jpeg
  } catch {
    throw new EditorError(415, `${name} can't be read as a HEIC photo.`)
  } finally {
    rmSync(folder, {recursive: true, force: true})
  }
}

/** Adds a photo to photos/, without its GPS coordinates, and returns its path as written in posts. */
async function savePhoto(file, folder, name) {
  const format = await sharp(file).metadata().then(metadata => metadata.format, () => undefined)
  if (!EXTENSIONS[format]) throw new EditorError(415, `${name} is not a JPEG, PNG or WebP photo.`)

  findGps(file, {erase: true})
  if (hasGps(await sharp(file).metadata())) {
    throw new EditorError(422, `${name} has location data that can't be removed here. Export it again without the location.`)
  }

  const folders = folder.split('/').map(slugify).filter(Boolean)
  const base = slugify(name.replace(/\.[^.]*$/, '')) || 'photo'
  for (let number = 1; ; number++) {
    const path = [...folders, base + (number > 1 ? `-${number}` : '') + EXTENSIONS[format]].join('/')
    const target = join(PHOTOS_DIR, path)
    if (!existsSync(target)) {
      mkdirSync(dirname(target), {recursive: true})
      writeFileSync(target, file)
      return path
    }
    if (readFileSync(target).equals(file)) return path
  }
}

/**
 * Adds the public lines of a ride to src/constants/routes/, and returns the name of its file as written in posts. The
 * editor has already removed everything private; this makes sure of it. `privatePlaces` are remembered outside the project.
 */
function saveRoute({name, lines, privatePlaces}) {
  const text = JSON.stringify(lines)
  const problem = findRouteProblem(text, [...readPrivatePlaces(), ...privatePlaces])
  if (problem) throw new EditorError(422, `This ride ${problem}.`)

  // Otherwise the next commit would fail, without a way to solve it here
  const conflict = readdirSync(ROUTES_DIR).find(file => findRouteProblem(readFileSync(join(ROUTES_DIR, file), 'utf8'), privatePlaces))
  if (conflict) {
    throw new EditorError(409, `The map ${conflict} already passes this start or finish. Replace that map first, or allow this place on other maps.`)
  }

  const base = slugify(name) || 'route'
  let newName = base
  for (let number = 2; isRoute(newName); number++) newName = `${base}-${number}`
  writeFileSync(getRouteFile(newName), text)
  addPrivatePlaces(privatePlaces)
  return newName
}

function readRoute(name) {
  if (!isRoute(name)) throw new EditorError(404, `Route not found: ${name}`)
  return JSON.parse(readFileSync(getRouteFile(name), 'utf8'))
}

async function readBody(request) {
  const chunks = []
  let size = 0
  for await (const chunk of request) {
    size += chunk.length
    if (size > MAX_BODY) throw new EditorError(413, 'This file is too large.')
    chunks.push(chunk)
  }
  return Buffer.concat(chunks)
}

/**
 * Only this computer may use the editor, and only from its own pages: any open website can send requests to localhost, and
 * even give localhost a name of its own.
 */
function checkAccess(request) {
  const isLocal = /^(::1|(::ffff:)?127\.\d+\.\d+\.\d+)$/.test(request.socket.remoteAddress ?? '')
  const isOwnPage = request.method === 'GET' || request.headers.origin === `http://${request.headers.host}`
  const isOwnName = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(request.headers.host ?? '')
  if (!isLocal || !isOwnPage || !isOwnName) throw new EditorError(403, 'The editor works only on this computer.')
}

async function handle(request) {
  checkAccess(request)
  const {pathname, searchParams} = new URL(request.url, 'http://localhost')
  switch (`${request.method} ${pathname}`) {
    case 'GET /posts':
      return [...readPosts().values()]
    case 'PUT /posts':
      return savePost(JSON.parse((await readBody(request)).toString('utf8')))
    case 'DELETE /posts':
      return deletePost(JSON.parse((await readBody(request)).toString('utf8')))
    case 'POST /photos':
      return {path: await savePhoto(await readBody(request), searchParams.get('folder') ?? '', searchParams.get('name') ?? '')}
    case 'POST /heic':
      return convertHeic(await readBody(request), searchParams.get('name') ?? '')
    case 'GET /routes':
      return {lines: readRoute(searchParams.get('name') ?? '')}
    case 'POST /routes':
      return {name: saveRoute(JSON.parse((await readBody(request)).toString('utf8')))}
    // Not a GET, which browsers send without saying from which page
    case 'POST /private-places':
      return {places: readPrivatePlaces()}
    default:
      throw new EditorError(404, 'Unknown request.')
  }
}

/**
 * Lets the post editor (src/editor) read and write the files of posts and photos, at <base>editor-api/. It exists only
 * in the dev server.
 */
export default function editor() {
  return {
    name: 'editor',
    apply: 'serve',

    configureServer(server) {
      server.middlewares.use(`${server.config.base}editor-api`, async (request, response) => {
        let status = 200
        let body
        try {
          body = await handle(request)
        } catch (error) {
          if (!(error instanceof EditorError)) server.config.logger.error(error.stack)
          status = error.status ?? 500
          body = {error: error.message}
        }
        response.statusCode = status
        const isPhotoFile = Buffer.isBuffer(body)
        response.setHeader('Content-Type', isPhotoFile ? 'image/jpeg' : 'application/json')
        response.end(isPhotoFile ? body : JSON.stringify(body))
      })
    },
  }
}
