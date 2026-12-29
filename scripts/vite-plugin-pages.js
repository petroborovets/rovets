import {mkdirSync, readdirSync, readFileSync, writeFileSync} from 'node:fs'
import {dirname, join} from 'node:path'
import sharp from 'sharp'
import {LANGUAGES, localizePath} from '../src/utils/languages.js'
import {formatPageTitle, SITE_NAME} from '../src/utils/pageTitle.js'
import {SITE_PHOTO} from './photo-files.js'
import {loadRenderer} from './prerender.js'

const ROOT = join(import.meta.dirname, '..')

const readJson = path => JSON.parse(readFileSync(join(ROOT, path), 'utf8'))

const POSTS_DIR = 'src/constants/posts'

const ORIGIN = 'https://petroborovets.github.io'

const TEXTS = {
  en: {
    siteDescription: 'A personal blog about cycling, travel and development.',
    photos: {name: 'Photos', description: 'Photos from rides and travels.'},
    about: {name: 'About', description: readJson('src/constants/about-page.json').subHeaderText},
    contact: {
      name: 'Contact',
      description: 'Have a question about a post, or just want to say hello? Drop me a line.',
    },
    categoryName: category => category.name,
    categoryPosts: name => `${name} posts on ${SITE_NAME}`,
  },
  ukr: {
    siteDescription: 'Особистий блог про велоспорт, подорожі та розробку.',
    photos: {name: 'Фото', description: 'Фото з велопоїздок і подорожей.'},
    about: {name: 'Про нас', description: readJson('src/constants/about-page.json').subHeaderTextUkr},
    contact: {
      name: 'Контакти',
      description: 'Маєте запитання щодо допису чи просто хочете привітатися? Напишіть мені.',
    },
    categoryName: category => category.nameUkr,
    categoryPosts: name => `Дописи ${SITE_NAME} у категорії «${name}»`,
  },
}

// The size that chat apps and social networks ask for
const PREVIEW = {width: 1200, height: 630}
const DESCRIPTION_LENGTH = 200

const escapeHtml = text => text
  .replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')

/** The beginning of a long text, cut between words. */
function cutText(text) {
  if (text.length <= DESCRIPTION_LENGTH) return text
  return text.slice(0, DESCRIPTION_LENGTH).replace(/[\s.,:;–—-]+\S*$/, '') + '…'
}

/** The beginning of a post's HTML text. */
const summarize = html => cutText(html.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim())

/** Previews are wider than photos. `position` is the part to keep: the center, unless the post says otherwise. */
const getPostPhoto = post => ({photo: `photos/${post.image}`, position: post.previewPosition})

const sitePhoto = {photo: `photos/${SITE_PHOTO}`, position: 'bottom'}

/** A post's date as 2025-03-26. Not toISOString: midnight here is still the day before in UTC. */
function toIsoDate(date) {
  const parsed = new Date(date)
  const pad = number => String(number).padStart(2, '0')
  return `${parsed.getFullYear()}-${pad(parsed.getMonth() + 1)}-${pad(parsed.getDate())}`
}

/** The posts in a language, newest first. Only the English files have `previewPosition`. */
function getPosts(language) {
  return readdirSync(join(ROOT, POSTS_DIR, language))
    .filter(file => file.endsWith('.json'))
    .map(file => ({
      ...readJson(`${POSTS_DIR}/${language}/${file}`),
      previewPosition: readJson(`${POSTS_DIR}/en/${file}`).previewPosition,
    }))
    .sort((a, b) => Date.parse(b.date) - Date.parse(a.date))
}

/**
 * Every page of the site in a language. `path` is the English one, "/" for the home page, and `url` the address in the
 * language. Keep the pages in sync with src/routes.jsx.
 *
 * `isUnlisted` keeps a page out of search engines: hidden posts, and categories that have nothing to show.
 */
function getPages(language, siteUrl) {
  const texts = TEXTS[language]
  const posts = getPosts(language)
  const {categories} = readJson('src/constants/categories.json')

  return [
    {path: '/', description: texts.siteDescription, ...sitePhoto},
    {path: '/photos', ...texts.photos, ...sitePhoto},
    {path: '/about', ...texts.about, ...sitePhoto},
    {path: '/contact', ...texts.contact, photo: 'src/assets/thumbs/contact/contact-2000.jpg'},
    ...categories.map(category => {
      const name = texts.categoryName(category)
      const categoryPosts = posts.filter(post => post.category === category.id && !post.hidden)
      const [newestPost] = categoryPosts
      return {
        path: `/category/${category.id}`,
        name,
        description: newestPost
          ? cutText(`${texts.categoryPosts(name)}: ${categoryPosts.map(({title}) => title).join(', ')}`)
          : texts.siteDescription,
        ...(newestPost ? getPostPhoto(newestPost) : sitePhoto),
        isUnlisted: !newestPost,
      }
    }),
    ...posts.map(post => ({
      path: `/post/${post.id}`,
      name: post.title,
      description: summarize(post.headSection.headingText),
      ...getPostPhoto(post),
      post,
      isUnlisted: Boolean(post.hidden),
    })),
  ].map(page => ({...page, language, url: getUrl(page.path, language, siteUrl)}))
}

const getUrl = (path, language, siteUrl) => siteUrl + localizePath(path, language).slice(1)

/** Both languages share the photo of a link preview. */
const getPreviewFile = ({path}) => `previews/${path.slice(1) || 'home'}.jpg`

/** Where search engines find the page in each language, itself included. English is for everyone else. */
function renderAlternates({path}, siteUrl) {
  const alternates = Object.entries(LANGUAGES).map(([language, {code}]) => [code, getUrl(path, language, siteUrl)])
  return [...alternates, ['x-default', getUrl(path, 'en', siteUrl)]]
    .map(([code, url]) => `<link rel="alternate" hreflang="${code}" href="${escapeHtml(url)}" />`)
}

/** What the page is, for search engines: https://schema.org in JSON-LD. */
function getStructuredData({path, post, description, language, url}, siteUrl) {
  const inLanguage = LANGUAGES[language].code
  const site = {'@type': 'WebSite', name: SITE_NAME, url: getUrl('/', language, siteUrl), inLanguage}
  if (path === '/') return {...site, description}
  if (!post) return null
  return {
    '@type': 'BlogPosting',
    headline: post.title,
    description,
    image: siteUrl + getPreviewFile({path}),
    datePublished: toIsoDate(post.date),
    author: {'@type': 'Person', name: post.author},
    mainEntityOfPage: url,
    inLanguage,
    isPartOf: site,
  }
}

function renderHead(page, siteUrl) {
  const title = formatPageTitle(page.name, page.language)
  const otherLanguage = page.language === 'en' ? 'ukr' : 'en'
  const meta = {
    'og:site_name': SITE_NAME,
    'og:type': page.post ? 'article' : 'website',
    'og:title': page.name ?? title,
    'og:description': page.description,
    'og:url': page.url,
    'og:locale': LANGUAGES[page.language].locale,
    'og:locale:alternate': LANGUAGES[otherLanguage].locale,
    'og:image': siteUrl + getPreviewFile(page),
    'og:image:width': String(PREVIEW.width),
    'og:image:height': String(PREVIEW.height),
    'og:image:alt': page.name ?? title,
    ...(page.post && {'article:published_time': toIsoDate(page.post.date)}),
  }
  const structuredData = getStructuredData(page, siteUrl)

  return [
    `<title>${escapeHtml(title)}</title>`,
    `<meta name="description" content="${escapeHtml(page.description)}" />`,
    // Search results may show a large photo only if the page allows it
    `<meta name="robots" content="${page.isUnlisted ? 'noindex' : 'max-image-preview:large'}" />`,
    `<link rel="canonical" href="${escapeHtml(page.url)}" />`,
    ...renderAlternates(page, siteUrl),
    ...Object.entries(meta).map(([property, content]) => `<meta property="${property}" content="${escapeHtml(content)}" />`),
    '<meta name="twitter:card" content="summary_large_image" />',
    ...(structuredData ? [renderStructuredData(structuredData)] : []),
    hideOutdatedPage(page),
  ].join('\n    ')
}

// Escaped, so that no text can close the script
const renderStructuredData = data => '<script type="application/ld+json">'
  + JSON.stringify({'@context': 'https://schema.org', ...data}).replaceAll('<', '\\u003c') + '</script>'

/**
 * The page in the file has all albums open. A visitor who chose otherwise, or came by an old /rovets/#/... link, would
 * see it for a moment before the app draws the right one, so it is hidden from them. So is an English page from those who
 * chose Ukrainian, as App.jsx may send them to the Ukrainian one. The keys are those of languages.js and
 * useHiddenAlbums.js.
 */
const hideOutdatedPage = ({language}) => `<script>
      try {
        const {${language === 'en' ? 'language, ' : ''}hiddenAlbums = "[]"} = localStorage
        if (${language === 'en' ? 'language === "ukr" || ' : ''}hiddenAlbums !== "[]" || location.hash.startsWith("#/")) {
          document.head.insertAdjacentHTML("beforeend", "<style>[data-prerendered] {display: none}</style>")
        }
      } catch {}
    </script>`

/** For search engines. Only posts have a known date. */
function renderSitemap(pages) {
  const urls = pages.filter(page => !page.isUnlisted).map(({url, post}) =>
    `  <url><loc>${escapeHtml(url)}</loc>${post ? `<lastmod>${toIsoDate(post.date)}</lastmod>` : ''}</url>`)
  return ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls, '</urlset>', ''].join('\n')
}

/**
 * Writes an HTML file for every page in each language, with its own title, link preview and content, and a sitemap.
 *
 * The content is there for search engines and for the first moment of a visit. The app then draws the page again from
 * scratch instead of hydrating it, because hidden albums are known only in the browser.
 *
 * GitHub Pages has no SPA fallback: it only serves files that exist. It does serve `post/8.html` for `/post/8`.
 * 404.html, a plain copy of index.html, lets the app handle any other URL.
 */
export default function pages() {
  let siteUrl

  return {
    name: 'pages',
    // Not in the build that prerenders the pages, see prerender.js
    apply: ({build}, {command}) => command === 'build' && !build?.ssr,

    configResolved({base}) {
      siteUrl = ORIGIN + base
    },

    async generateBundle() {
      await Promise.all(getPages('en', siteUrl).map(async page => {
        // JPEG, because not every app shows WebP. Sharp drops all metadata.
        const source = await sharp(join(ROOT, page.photo)).autoOrient()
          .resize({...PREVIEW, position: page.position ?? 'center'})
          .jpeg({quality: 82}).toBuffer()
        this.emitFile({type: 'asset', fileName: getPreviewFile(page), source})
      }))
    },

    async writeBundle({dir}) {
      const template = readFileSync(join(dir, 'index.html'), 'utf8')
      const title = /<title>.*<\/title>/
      if (!title.test(template)) this.error('index.html has no <title> to replace')
      const htmlTag = '<html lang="en">'
      if (!template.includes(htmlTag)) this.error('index.html has no <html lang="en"> to replace')
      const root = '<div id="root"></div>'
      if (!template.includes(root)) this.error('index.html has no empty #root to fill')

      writeFileSync(join(dir, '404.html'), template)
      const pages = Object.keys(LANGUAGES).flatMap(language => getPages(language, siteUrl))
      writeFileSync(join(dir, 'sitemap.xml'), renderSitemap(pages))

      const renderPage = await loadRenderer()
      for (const page of pages) {
        const content = await renderPage(page.url)
        const file = join(dir, `${page.url.slice(siteUrl.length) || 'index'}.html`)
        mkdirSync(dirname(file), {recursive: true})
        writeFileSync(file, template
          .replace(htmlTag, `<html lang="${LANGUAGES[page.language].code}">`)
          .replace(title, () => renderHead(page, siteUrl))
          .replace(root, () => `<div id="root"><div data-prerendered>${content}</div></div>`))
      }
    },
  }
}
