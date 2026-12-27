import {existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync} from 'node:fs'
import {homedir} from 'node:os'
import {dirname, join} from 'node:path'
import {getDistanceTo, isCleanRoute, MIN_HIDDEN} from '../src/editor/route.js'

const ROOT = join(import.meta.dirname, '..')

export const ROUTES_DIR = join(ROOT, 'src/constants/routes')

// The places that no map may show. Outside the project, because the project is public.
const PRIVATE_PLACES = join(homedir(), '.config/rovets/private-places.json')

// Recordings of rides, with times and the way home
const RIDE_FILE = /\.(gpx|fit|tcx|kml|kmz)(\.gz)?$/i

export const isRideFile = path => RIDE_FILE.test(path)

export const getRouteFile = name => join(ROUTES_DIR, `${name}.json`)

/** Whether `name`, as written in posts, is a file in src/constants/routes/. */
export const isRoute = name => /^[a-z0-9-]+$/.test(name) && existsSync(getRouteFile(name))

/** Every route that a post uses. */
export function findPostRoutes(post) {
  return (post.sections ?? []).flatMap(section => section.children ?? [])
    .filter(child => child.type === 'route').map(child => child.value)
}

/** A list of [longitude, latitude]. */
export function readPrivatePlaces() {
  return existsSync(PRIVATE_PLACES) ? JSON.parse(readFileSync(PRIVATE_PLACES, 'utf8')) : []
}

export function addPrivatePlaces(places) {
  const known = readPrivatePlaces()
  // Rides that start at the same door add it only once
  const added = places.filter(place => !known.some(other => getDistanceTo([[other, other]], place) < 30))
  if (!added.length) return
  mkdirSync(dirname(PRIVATE_PLACES), {recursive: true, mode: 0o700})
  writeFileSync(PRIVATE_PLACES, JSON.stringify([...known, ...added], null, 2), {mode: 0o600})
}

/** Why the text of a route file must not be published, or null if it may. */
export function findRouteProblem(text, places = readPrivatePlaces()) {
  let route
  try {
    route = JSON.parse(text)
  } catch {
    return 'is not valid JSON'
  }
  if (!isCleanRoute(route)) return 'contains more than a rounded line. Add the ride in the post editor instead'
  // Without the coordinates, because this may end up in a public log
  if (places.some(place => getDistanceTo(route, place) < MIN_HIDDEN)) return 'passes one of your private places'
  return null
}

/** Ride recordings anywhere in the project. */
export function findRideFiles() {
  const skipped = new Set(['node_modules', '.git', 'dist'])
  return readdirSync(ROOT, {withFileTypes: true})
    .filter(entry => !skipped.has(entry.name))
    .flatMap(entry => entry.isDirectory()
      ? readdirSync(join(ROOT, entry.name), {recursive: true}).map(name => join(entry.name, name))
      : [entry.name])
    .filter(isRideFile)
}
