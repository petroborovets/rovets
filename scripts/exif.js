// Minimal EXIF support: reads the camera details shown on the site and removes GPS data without touching the pixels.

import {Buffer} from 'node:buffer'

const TYPE_SIZES = {1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 7: 1, 9: 4, 10: 8}
const EXIF_IFD = 0x8769
const GPS_IFD = 0x8825

// `start` is where the TIFF header begins; every offset inside EXIF is relative to it
function openTiff(buffer, start) {
  const order = buffer.toString('latin1', start, start + 2)
  if (order !== 'II' && order !== 'MM') return null
  const little = order === 'II'
  const u16 = at => little ? buffer.readUInt16LE(at) : buffer.readUInt16BE(at)
  const u32 = at => little ? buffer.readUInt32LE(at) : buffer.readUInt32BE(at)
  if (u16(start + 2) !== 42) return null

  const writeU16 = (value, at) => little ? buffer.writeUInt16LE(value, at) : buffer.writeUInt16BE(value, at)

  function entries(ifdOffset) {
    const ifd = start + ifdOffset
    return Array.from({length: u16(ifd)}, (_, i) => {
      const at = ifd + 2 + i * 12
      const type = u16(at + 2)
      const count = u32(at + 4)
      const size = (TYPE_SIZES[type] ?? 1) * count
      return {at, tag: u16(at), type, count, size, dataAt: size > 4 ? start + u32(at + 8) : at + 8}
    })
  }

  function value({type, count, dataAt}) {
    if (type === 2) return buffer.toString('utf8', dataAt, dataAt + count).replace(/\0.*$/s, '').trim()
    if (type === 3) return u16(dataAt)
    if (type === 4) return u32(dataAt)
    if (type === 5) return u32(dataAt) / u32(dataAt + 4)
    return undefined
  }

  return {firstIfd: u32(start + 4), entries, value, u16, u32, writeU16}
}

function formatShutter(seconds) {
  return seconds >= 0.3 ? `${Number(seconds.toFixed(1))}s` : `1/${Math.round(1 / seconds)}s`
}

/** "2024:05:09 09:19:54" as "2024-05-09T09:19:54". Cameras write zeros or blanks when they don't know the time. */
function formatTakenAt(text) {
  const [, year, month, day, time] = text?.match(/^([1-9]\d{3}):(\d\d):(\d\d) (\d\d:\d\d:\d\d)/) ?? []
  const takenAt = `${year}-${month}-${day}T${time}`
  return Number.isNaN(Date.parse(takenAt)) ? undefined : takenAt
}

/** Camera details from a raw EXIF block (as returned by sharp), or null if there are none. */
export function readCameraDetails(exif) {
  if (!exif) return null
  const start = exif.toString('latin1', 0, 6) === 'Exif\0\0' ? 6 : 0
  const tiff = openTiff(exif, start)
  if (!tiff) return null

  const main = tiff.entries(tiff.firstIfd)
  const pointer = main.find(entry => entry.tag === EXIF_IFD)
  const all = [...main, ...(pointer ? tiff.entries(tiff.value(pointer)) : [])]
  const get = tag => {
    const entry = all.find(entry => entry.tag === tag)
    const value = entry && tiff.value(entry)
    return value || undefined // also drops 0 and NaN, which cameras write for "unknown"
  }

  const camera = get(0x0110)
  if (!camera) return null
  const shutter = get(0x829a)
  const aperture = get(0x829d)
  const focalLength = get(0x920a)
  return {
    camera,
    lens: get(0xa434),
    focalLength: focalLength && `${Number(focalLength.toFixed(1))}mm`,
    focalLength35: get(0xa405) && `${get(0xa405)}mm`, // full-frame equivalent, the familiar number for phones
    aperture: aperture && `f/${Number(aperture.toFixed(1))}`,
    shutter: shutter && formatShutter(shutter),
    iso: get(0x8827),
    takenAt: formatTakenAt(get(0x9003)), // the camera's local time, without a time zone
  }
}

// Photo editors repeat the coordinates in XMP, as attributes or as elements
const XMP_GPS = /^exif:GPS(\w+)(="[^"]*"|>[^<]*<\/exif:GPS\1>)/

function findXmpGps(file, erase) {
  let found = 0
  for (let at = file.indexOf('exif:GPS'); at !== -1; at = file.indexOf('exif:GPS', at + 1)) {
    const [match] = file.toString('latin1', at, at + 500).match(XMP_GPS) ?? []
    if (!match) continue
    found++
    // An element also has a "<" before its name
    if (erase) file.fill(' ', match.endsWith('>') ? at - 1 : at, at + match.length)
  }
  return found
}

/**
 * Finds GPS data anywhere in an image file, and erases it in place when `erase` is set. Scans the whole file because
 * phones can embed extra images that carry their own EXIF.
 */
export function findGps(file, {erase = false} = {}) {
  let found = findXmpGps(file, erase)
  const marker = Buffer.from('Exif\0\0')
  for (let at = file.indexOf(marker); at !== -1; at = file.indexOf(marker, at + 1)) {
    const start = at + marker.length
    const tiff = openTiff(file, start)
    if (!tiff) continue
    const main = tiff.entries(tiff.firstIfd)
    const gps = main.find(entry => entry.tag === GPS_IFD)
    if (!gps) continue
    found++
    if (!erase) continue

    const gpsOffset = tiff.value(gps)
    for (const entry of tiff.entries(gpsOffset)) {
      file.fill(0, entry.dataAt, entry.dataAt + entry.size)
      file.fill(0, entry.at, entry.at + 12)
    }
    tiff.writeU16(0, start + gpsOffset)

    // Remove the pointer: move the entries after it, and the 4-byte link to the next IFD, one slot up
    const end = start + tiff.firstIfd + 2 + main.length * 12 + 4
    file.copyWithin(gps.at, gps.at + 12, end)
    file.fill(0, end - 12, end)
    tiff.writeU16(main.length - 1, start + tiff.firstIfd)
  }
  return found
}
