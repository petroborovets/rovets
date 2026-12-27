import {Buffer} from 'node:buffer'
import {createHash} from 'node:crypto'
import {existsSync, mkdirSync, readdirSync, readFileSync, renameSync, writeFileSync} from 'node:fs'
import {dirname, join, relative} from 'node:path'
import sharp from 'sharp'
import {slugify} from '../src/editor/slugify.js'
import {findGps} from './exif.js'
import {findPostPhotos, isPhoto, PHOTOS_DIR, POSTS_DIR, SITE_PHOTO} from './photo-files.js'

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

function savePost({id, slug, versions, files}) {
  const posts = readPosts()
  const existing = id === null ? null : findPost(posts, id, versions)

  for (const language of LANGUAGES) {
    const missing = findPostPhotos(files[language]).find(path => !isPhoto(path))
    if (missing) throw new EditorError(400, `Photo not found: photos/${missing}`)
  }

  const newId = existing ? id : Math.max(0, ...posts.keys()) + 1
  const newVersions = {}
  for (const language of LANGUAGES) {
    const file = existing?.[language].file ?? `${newId}-${slugify(slug) || 'post'}.json`
    const text = JSON.stringify({...files[language], id: newId}, null, 2)
    newVersions[language] = getVersion(text)
    if (newVersions[language] !== existing?.[language].version) writeFileSync(join(POSTS_DIR, language, file), text)
  }
  return {id: newId, versions: newVersions}
}

/**
 * Moves a post, and the photos that nothing else uses, to a folder of its own in .deleted-posts/. The folder repeats the
 * structure of the project, so copying its content back restores the post.
 */
function deletePost({id, versions}) {
  const posts = readPosts()
  const post = findPost(posts, id, versions)
  posts.delete(id)

  const findPhotos = entry => LANGUAGES.flatMap(language => entry[language] ? findPostPhotos(entry[language].post) : [])
  const stillUsed = new Set([SITE_PHOTO, ...[...posts.values()].flatMap(findPhotos)])
  const photos = [...new Set(findPhotos(post))].filter(path => !stillUsed.has(path) && isPhoto(path))

  const time = new Date().toISOString().slice(0, 19).replaceAll(':', '-')
  const folder = join(DELETED_DIR, `${time}-${post.en.file.replace(/\.json$/, '')}`)
  const files = [
    // First, so that no post is ever without its photos
    ...LANGUAGES.map(language => join(POSTS_DIR, language, post[language].file)),
    ...photos.map(path => join(PHOTOS_DIR, path)),
  ]
  for (const file of files) {
    const target = join(folder, relative(ROOT, file))
    mkdirSync(dirname(target), {recursive: true})
    renameSync(file, target)
  }
  return {folder: relative(ROOT, folder)}
}

/** Whether a photo still has coordinates, in any format that sharp can read. */
function hasGps({exif, xmp}) {
  const prefix = Buffer.from('Exif\0\0')
  if (exif && findGps(exif.indexOf(prefix) === 0 ? exif : Buffer.concat([prefix, exif]))) return true
  return Boolean(xmp?.includes('GPSLatitude') || xmp?.includes('GPSLongitude'))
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

/** Only this computer may use the editor, and only from its own pages: any open website can send requests to localhost. */
function checkAccess(request) {
  const isLocal = /^(::1|(::ffff:)?127\.\d+\.\d+\.\d+)$/.test(request.socket.remoteAddress ?? '')
  const isOwnPage = request.method === 'GET' || request.headers.origin === `http://${request.headers.host}`
  if (!isLocal || !isOwnPage) throw new EditorError(403, 'The editor works only on this computer.')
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
        response.setHeader('Content-Type', 'application/json')
        response.end(JSON.stringify(body))
      })
    },
  }
}
