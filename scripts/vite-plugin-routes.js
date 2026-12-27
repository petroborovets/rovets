import {readdirSync, readFileSync} from 'node:fs'
import {join} from 'node:path'
import {POSTS_DIR} from './photo-files.js'
import {findPostRoutes, findRideFiles, findRouteProblem, isRoute, ROUTES_DIR} from './route-files.js'

/** Fails the build if a route contains more than its line, if a post uses a missing one, or if a ride file got in. */
export default function routes() {
  return {
    name: 'routes',
    apply: 'build',

    buildStart() {
      const [rideFile] = findRideFiles()
      if (rideFile) this.error(`${rideFile} is a recorded ride, with times and the way home. Delete it from the project.`)

      for (const name of readdirSync(ROUTES_DIR)) {
        const problem = findRouteProblem(readFileSync(join(ROUTES_DIR, name), 'utf8'))
        if (problem) this.error(`src/constants/routes/${name} ${problem}.`)
      }

      for (const name of readdirSync(POSTS_DIR, {recursive: true})) {
        if (!name.endsWith('.json')) continue
        const missing = findPostRoutes(JSON.parse(readFileSync(join(POSTS_DIR, name), 'utf8'))).find(route => !isRoute(route))
        if (missing !== undefined) this.error(`${name} uses a missing route: ${missing}`)
      }
    },
  }
}
