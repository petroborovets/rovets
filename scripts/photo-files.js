import {existsSync} from 'node:fs'
import {join, sep} from 'node:path'

const ROOT = join(import.meta.dirname, '..')

export const PHOTOS_DIR = join(ROOT, 'photos')
export const POSTS_DIR = join(ROOT, 'src/constants/posts')

// For link previews of pages without a photo of their own
export const SITE_PHOTO = 'cycling/two-wheels/hodovytsya.jpeg'

/** Whether `path`, as written in posts, is a file in photos/. */
export function isPhoto(path) {
  const file = join(PHOTOS_DIR, path)
  return file.startsWith(PHOTOS_DIR + sep) && existsSync(file)
}

/** Every photo path that a post uses, relative to photos/. */
export function findPostPhotos(post) {
  const children = (post.sections ?? []).flatMap(section => section.children ?? [])
  return [
    post.image,
    ...children.filter(child => child.type === 'image').map(child => child.value),
    ...children.filter(child => child.type === 'images').flatMap(child => child.value),
  ].filter(Boolean)
}
