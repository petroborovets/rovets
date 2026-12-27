import {mkdirSync, readdirSync, readFileSync, writeFileSync} from 'node:fs'
import {dirname, join} from 'node:path'
import sharp from 'sharp'
import {formatPageTitle} from '../src/utils/pageTitle.js'
import {SITE_PHOTO} from './photo-files.js'

const ROOT = join(import.meta.dirname, '..')
const POSTS_DIR = join(ROOT, 'src/constants/posts/en')

const ORIGIN = 'https://petroborovets.github.io'
const SITE_DESCRIPTION = 'A personal blog about cycling, travel and development.'

// The size that chat apps and social networks ask for
const PREVIEW = {width: 1200, height: 630}
const DESCRIPTION_LENGTH = 200

const readJson = path => JSON.parse(readFileSync(join(ROOT, path), 'utf8'))

const escapeHtml = text => text
  .replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')

/** The beginning of a post's HTML text, cut between words. */
function summarize(html) {
  const text = html.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim()
  if (text.length <= DESCRIPTION_LENGTH) return text
  return text.slice(0, DESCRIPTION_LENGTH).replace(/[\s.,:;–—-]+\S*$/, '') + '…'
}

/** Previews are wider than photos. `position` is the part to keep: the center, unless the post says otherwise. */
const getPostPhoto = post => ({photo: `photos/${post.image}`, position: post.previewPosition})

const sitePhoto = {photo: `photos/${SITE_PHOTO}`, position: 'bottom'}

/**
 * Every page of the site. `path` is empty for the home page. Keep them in sync with src/App.jsx.
 *
 * Previews are in English: a link is the same in both languages, and apps read it without running the site.
 */
function getPages() {
  const posts = readdirSync(POSTS_DIR)
    .filter(file => file.endsWith('.json'))
    .map(file => JSON.parse(readFileSync(join(POSTS_DIR, file), 'utf8')))
    .sort((a, b) => Date.parse(b.date) - Date.parse(a.date))
  const {categories} = readJson('src/constants/categories.json')

  return [
    {path: '', description: SITE_DESCRIPTION, ...sitePhoto},
    {path: 'photos', name: 'Photos', description: 'Photos from rides and travels.', ...sitePhoto},
    {path: 'about', name: 'About', description: readJson('src/constants/about-page.json').subHeaderText, ...sitePhoto},
    {
      path: 'contact',
      name: 'Contact',
      description: 'Have a question about a post, or just want to say hello? Drop me a line.',
      photo: 'src/assets/thumbs/contact/contact-2000.jpg',
    },
    ...categories.map(({id, name}) => {
      const newestPost = posts.find(post => post.category === id && !post.hidden)
      return {
        path: `category/${id}`,
        name,
        description: SITE_DESCRIPTION,
        ...(newestPost ? getPostPhoto(newestPost) : sitePhoto),
      }
    }),
    ...posts.map(post => ({
      path: `post/${post.id}`,
      name: post.title,
      description: summarize(post.headSection.headingText),
      ...getPostPhoto(post),
      isPost: true,
    })),
  ]
}

const getPreviewFile = ({path}) => `previews/${path || 'home'}.jpg`

function renderHead(page, siteUrl) {
  const title = formatPageTitle(page.name)
  const meta = {
    'og:site_name': formatPageTitle(),
    'og:type': page.isPost ? 'article' : 'website',
    'og:title': page.name ?? title,
    'og:description': page.description,
    'og:url': siteUrl + page.path,
    'og:image': siteUrl + getPreviewFile(page),
    'og:image:width': String(PREVIEW.width),
    'og:image:height': String(PREVIEW.height),
  }

  return [
    `<title>${escapeHtml(title)}</title>`,
    `<meta name="description" content="${escapeHtml(page.description)}" />`,
    `<link rel="canonical" href="${escapeHtml(siteUrl + page.path)}" />`,
    ...Object.entries(meta).map(([property, content]) => `<meta property="${property}" content="${escapeHtml(content)}" />`),
    '<meta name="twitter:card" content="summary_large_image" />',
  ].join('\n    ')
}

/**
 * Writes an HTML file for every page, with its own title and link preview.
 *
 * GitHub Pages has no SPA fallback: it only serves files that exist. It does serve `post/8.html` for `/post/8`.
 * 404.html, a plain copy of index.html, lets the app handle any other URL.
 */
export default function pages() {
  let siteUrl

  return {
    name: 'pages',
    apply: 'build',

    configResolved({base}) {
      siteUrl = ORIGIN + base
    },

    async generateBundle() {
      await Promise.all(getPages().map(async page => {
        // JPEG, because not every app shows WebP. Sharp drops all metadata.
        const source = await sharp(join(ROOT, page.photo)).autoOrient()
          .resize({...PREVIEW, position: page.position ?? 'center'})
          .jpeg({quality: 82}).toBuffer()
        this.emitFile({type: 'asset', fileName: getPreviewFile(page), source})
      }))
    },

    writeBundle({dir}) {
      const template = readFileSync(join(dir, 'index.html'), 'utf8')
      const title = /<title>.*<\/title>/
      if (!title.test(template)) this.error('index.html has no <title> to replace')

      writeFileSync(join(dir, '404.html'), template)
      for (const page of getPages()) {
        const file = join(dir, `${page.path || 'index'}.html`)
        mkdirSync(dirname(file), {recursive: true})
        writeFileSync(file, template.replace(title, () => renderHead(page, siteUrl)))
      }
    },
  }
}
