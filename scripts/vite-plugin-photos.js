import {createHash} from 'node:crypto'
import {existsSync, mkdirSync, readdirSync, readFileSync, renameSync, writeFileSync} from 'node:fs'
import {join, sep} from 'node:path'
import process from 'node:process'
import sharp from 'sharp'
import {findGps, readCameraDetails} from './exif.js'
import {findPostPhotos, isPhoto, PHOTOS_DIR, POSTS_DIR} from './photo-files.js'

const CACHE_DIR = join(import.meta.dirname, '../node_modules/.cache/photos')

// For gallery thumbnails, tiles and cards on phones and regular screens (480), on 2x screens (800), cards on phones
// (1000), posts on regular screens, posts on 2x screens, and full screen on 4K
const WIDTHS = [320, 480, 800, 1000, 1600, 2560, 3840]
// Tiles and cards load many photos at once, so theirs are compressed more
const TILE_WIDTHS = [480, 800, 1000]

const MODULE_ID = 'virtual:photos'
const RESOLVED_ID = '\0' + MODULE_ID

/** Every photo path used by a post, relative to photos/. */
function findUsedPhotos() {
  const used = new Set()
  for (const name of readdirSync(POSTS_DIR, {recursive: true})) {
    if (!name.endsWith('.json')) continue
    const post = JSON.parse(readFileSync(join(POSTS_DIR, name), 'utf8'))
    for (const path of findPostPhotos(post)) {
      if (!isPhoto(path)) throw new Error(`${name} uses a missing photo: photos/${path}`)
      used.add(path)
    }
  }
  return [...used]
}

async function describePhoto(path) {
  const file = readFileSync(join(PHOTOS_DIR, path))
  if (findGps(file)) throw new Error(`photos/${path} contains GPS coordinates. Run: npm run photos:strip-gps`)

  const {autoOrient: {width, height}, exif} = await sharp(file).metadata()
  // Never upscale: a photo smaller than a step gets its own width as the last one
  const widths = [...new Set(WIDTHS.map(step => Math.min(step, width)))]
  return {width, height, widths, camera: readCameraDetails(exif) ?? undefined}
}

/**
 * A resized WebP, cached by content so that only new photos cost time. It keeps the color profile, because phone photos
 * use colors outside sRGB, and drops all other metadata.
 */
async function resizePhoto(path, width) {
  const file = readFileSync(join(PHOTOS_DIR, path))
  const {autoOrient} = await sharp(file).metadata()
  // The largest version is also the one for full screen
  const isTile = TILE_WIDTHS.includes(width) && width < autoOrient.width
  // smartSubsample keeps fine colored edges sharp, which WebP otherwise blurs
  const WEBP = {quality: isTile ? 80 : 90, smartSubsample: true}
  const key = createHash('sha256').update(file).update(JSON.stringify({width, WEBP, icc: true})).digest('hex')
  const cached = join(CACHE_DIR, `${key}.webp`)
  if (existsSync(cached)) return readFileSync(cached)

  const resized = await sharp(file).autoOrient().resize({width}).keepIccProfile().webp(WEBP).toBuffer()
  mkdirSync(CACHE_DIR, {recursive: true})
  // Rename so that an interrupted run can't leave half a file in the cache
  const temporary = `${cached}.${process.pid}.tmp`
  writeFileSync(temporary, resized)
  renameSync(temporary, cached)
  return resized
}

/** The average color of a photo, shown until it loads. A transparent photo has none, as it would show through. */
async function getColor(path, width) {
  const photo = sharp(await resizePhoto(path, width))
  const {isOpaque} = await photo.stats()
  if (!isOpaque) return undefined
  const color = await photo.resize(1, 1, {fit: 'fill'}).toColourspace('srgb').removeAlpha().raw().toBuffer()
  return `#${color.toString('hex')}`
}

/**
 * Publishes the photos that posts use as small WebP files, at <base>photos/<path>/<width>.webp, and exposes their
 * sizes, colors and camera details as `virtual:photos`. The originals in photos/ are never published.
 */
export default function photos() {
  let base

  return {
    name: 'photos',

    configResolved(config) {
      base = config.base
    },

    resolveId(id) {
      if (id === MODULE_ID) return RESOLVED_ID
    },

    async load(id) {
      if (id !== RESOLVED_ID) return
      const entries = await Promise.all(findUsedPhotos().map(async path => {
        const photo = await describePhoto(path)
        return [path, {...photo, color: await getColor(path, photo.widths[0])}]
      }))
      return `export default ${JSON.stringify(Object.fromEntries(entries))}`
    },

    async generateBundle() {
      // The build for prerendering (scripts/prerender.js) publishes nothing
      if (this.environment.config.build.ssr) return
      await Promise.all(findUsedPhotos().map(async path => {
        const {widths} = await describePhoto(path)
        for (const width of widths) {
          this.emitFile({type: 'asset', fileName: `photos/${path}/${width}.webp`, source: await resizePhoto(path, width)})
        }
      }))
    },

    configureServer(server) {
      server.watcher.on('all', (event, file) => {
        if (!file.startsWith(PHOTOS_DIR + sep) && !file.startsWith(POSTS_DIR + sep)) return
        const module = server.moduleGraph.getModuleById(RESOLVED_ID)
        if (!module) return
        server.moduleGraph.invalidateModule(module)
        server.ws.send({type: 'full-reload'})
      })

      server.middlewares.use(`${base}photos`, async (request, response, next) => {
        const [, path, width] = decodeURIComponent(request.url.split('?')[0]).match(/^\/(.+)\/(\d+)\.webp$/) ?? []
        if (!path || !isPhoto(path)) return next()
        try {
          const photo = await resizePhoto(path, Number(width))
          response.setHeader('Content-Type', 'image/webp')
          response.end(photo)
        } catch (error) {
          next(error)
        }
      })
    },
  }
}
