// Removes GPS coordinates from the photos in the repository, which is public. Run it after adding photos:
//   npm run photos:strip-gps
import {readdirSync, readFileSync, writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {findGps} from './exif.js'

const root = join(import.meta.dirname, '..')
let cleaned = 0

for (const folder of ['photos', 'public', 'src/assets']) {
  for (const name of readdirSync(join(root, folder), {recursive: true})) {
    if (!/\.(jpe?g|png|webp)$/i.test(name)) continue
    const path = join(root, folder, name)
    const file = readFileSync(path)
    if (findGps(file, {erase: true})) {
      writeFileSync(path, file)
      console.log(`Removed GPS: ${join(folder, name)}`)
      cleaned++
    }
  }
}

console.log(cleaned ? `Cleaned ${cleaned} photo(s).` : 'No GPS data found.')
