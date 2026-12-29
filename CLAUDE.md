# ROVETS blog

Personal bilingual (English/Ukrainian) blog. A static React 19 + Vite 8 single-page app in plain JavaScript (JSX, no
TypeScript), with no backend. The GitHub repo is `petroborovets/rovets`; the local folder is named `PeBoBlog`.

## Commands

Vite and React Router need Node 22.22+; `.nvmrc` pins 26. The nvm default on this machine may be older, so run `nvm use`
first (or prefix commands with `nvm exec`).

- `npm run dev`: dev server at http://localhost:5173/rovets/, with a post editor at `/rovets/editor`
- `npm run build`: production build into `dist/`
- `npm run lint`: ESLint, fails on any warning
- `npm run photos:strip-gps`: erases GPS coordinates from the photos; run it after adding any

There are no automated tests. Verify a change with lint, build, and a look at the affected pages in the browser.

## Deployment

Every push to `main` runs `.github/workflows/deploy.yml`, which publishes `dist/` straight to GitHub
Pages (Settings > Pages > Source must be "GitHub Actions"). There is deliberately no `gh-pages` branch: malware was
pushed to it in November 2026, so don't recreate it. Work on a branch and don't push to `main` unless asked.

## Architecture

- Routing uses `createBrowserRouter` in `src/App.jsx`, with the pages listed in `src/routes.jsx`, so URLs look like
  `/rovets/post/8`. The `/rovets` prefix comes from the Vite `base` (also the router's `basename`), so routes and links
  omit it (`/post/8`). It is repeated only in the redirect for old `/rovets/#/rovets/...` links in `App.jsx`.
- Every page has two addresses, `/post/8` in English and `/uk/post/8` in Ukrainian, and the address alone decides the
  language: `useLanguage` returns `en` or `ukr` (`uk` is only for addresses and HTML, see `src/utils/languages.js`).
  Link to other pages with `PageLink` and the English path, or pass it through `localizePath` before `navigate`; a plain
  `Link` would leave Ukrainian. UI labels are inline ternaries in the components.
- The language links are in the footer (on phones, in the menu). They open the same page and remember the choice in
  `localStorage`. It is used only in `App.jsx`: a visitor who chose Ukrainian and opens an English address from outside
  the site gets the Ukrainian page. Back, reloading and links within the site don't redirect.
- GitHub Pages has no SPA fallback, so `scripts/vite-plugin-pages.js` writes an HTML file per route and language (e.g.
  `post/8.html` and `uk/post/8.html`), with its own title, link preview tags and `hreflang` links to both, and a 1200x630
  photo in `previews/`, which the languages share. Posts and categories are picked up automatically; add any other new
  route there too, with its texts in both languages in `TEXTS`, and call `usePageTitle` in its page. It also writes
  `sitemap.xml` and structured data (JSON-LD), and marks hidden posts and empty categories `noindex`.
- Those files also contain the page itself, for search engines and the first moment of a visit. The build
  renders it in Node (`src/prerender.jsx`, `scripts/prerender.js`), so don't use `window` or `document` while rendering
  or at the top of a module, only in effects and event handlers. The app draws the page again instead of hydrating it.
  A choice remembered in `localStorage` that changes how a page looks must be added to `hideOutdatedPage` in
  `vite-plugin-pages.js`, or its visitors see the default for a moment.
- Each page has one `<h1>`; sections of a post are `<h2>`. A page that shows no heading uses `HiddenTitle.jsx`.
- Originals in `photos/` are never published. `scripts/vite-plugin-photos.js` turns the ones that posts use into
  metadata-free WebP files (320 to 3840 px wide) at `/rovets/photos/<path>/<width>.webp`, and exposes sizes and camera
  details as `virtual:photos`. Show them with `Photo.jsx` or `getPhotoSources`, never by building a URL. Results are
  cached in `node_modules/.cache/photos`.
- Posts are JSON files loaded with `import.meta.glob` in `src/utils/posts.js`, so a new file is picked up without
  registering it.
- Page changes animate with React's `<ViewTransition>`: `MainPageLayout.jsx` cross-fades pages, `PostCover.jsx` moves a
  post's cover between its card and its page, and the timing is in `App.css`. `getContext` in `App.jsx` is what makes
  Back animate. Don't use React Router's deprecated `viewTransition` prop.
- Keep `Photo` images lazy: React holds a page change for up to 500ms while other images load.
- On the lists of posts and the Photos page, a tile has its photo's average color (`color` from `virtual:photos`) until
  the photo fades in (`fadesIn` in `Photo.jsx`), and blocks below the first screen rise as they scroll into view
  (`useRisingBlocks.js`, `data-rise`). Both happen once per visit: a cover that is transparent when Back starts would
  break its animation. All posts are in the page at once; loading their texts separately pays off from about 40 posts.
- Photos in posts open full screen in a PhotoSwipe viewer (`src/components/common/photo/viewer/`). Wrap a `Photo` in
  `PhotoButton` to make it open; without it, a photo stays static. A gallery opens as its own set, all other photos of a
  post as another. The viewer adds a history entry so that Back closes it, and `getScrollKey` in `MainPageLayout.jsx`
  keeps the scroll position when it does.
- Ride maps (`src/components/common/post/section/child/route/`) use MapLibre with tiles from OpenFreeMap (free, no key).
  Until the map loads, or if it can't, an SVG shows the line at the same spot. The same map moves into a `<dialog>` to
  open full screen, with a history entry like the photo viewer. Dark mode recolors the light map style.
- Routes in `src/constants/routes/` are public, so they hold nothing but rounded lines, in the direction of travel.
  `src/editor/route.js` cuts at least 500 m around the start and finish in the browser, before anything is saved, so the
  markers on a map show where the public line starts and ends. Never write a route file by hand or from a script, and
  never put a recorded ride (GPX, FIT...) in the project. The build and a Git hook (`scripts/check-commit.js`) check
  this. The hook needs `git config core.hooksPath .githooks` once per clone. It also knows the private places, which are
  in `~/.config/rovets/`, outside the project.
- The Photos page (`/photos`) shows the photos of visible posts, except the Store category, grouped by post, as one
  viewer set. It includes only images with camera details (`isPhotograph` in `photoSources.js`), which leaves out
  screenshots, maps and drawings, but also photos that lost their EXIF data, e.g. in a messenger. The button in an
  album's heading hides its photos (`PhotoAlbum.jsx`), which also leaves them out of the viewer; `useHiddenAlbums.js`
  remembers it in `localStorage`.
- Up to 740px wide, the header is one row that stays at the top, with a full-screen menu (`PhoneMenu.jsx`). An open menu
  has its own history entry, like the photo viewer, so Back closes it. Anything else that sticks to the top needs
  `top: var(--sticky-header)`, the height of that row (0 on wider screens).
- The post editor (`src/editor`) exists only in the dev server: `App.jsx` adds its routes when `import.meta.env.DEV` is
  set, so builds leave it out. It reads and writes the files through `scripts/vite-plugin-editor.js`, which accepts only
  requests from this computer and from its own page; keep those checks. It never commits anything. Deleted posts move to
  `.deleted-posts/`, which Git ignores. A new block type or post field must also be added to `src/editor/postModel.js`.
- Styling is CSS Modules, one per component, imported as `s`.
- Colors, fonts, shadows, corner radius and the text width are CSS variables at the top of `App.css`. Use them instead of
  fixed values: dark mode follows the system setting and only swaps the variables.
- The logo is drawn in `LogoMark.jsx` and again in `public/favicon.svg`, which switches to dark mode by itself.
  `favicon.png` and `apple-touch-icon.png` are the same drawing on white, for browsers and phones that need a PNG.
- Fonts are self-hosted npm packages imported in `main.jsx`. Libre Baskerville has no Cyrillic letters, so Ukrainian
  headings use Source Serif 4.
- In posts, text is limited to `--text-width` while photos, galleries and maps use the full width.

## Writing posts

The editor does all of this for you, including copying photos to `photos/` without their GPS data and turning HEIC photos
into JPEG (with `sips`, so only on a Mac). These are the rules for editing the files by hand. The editor opens a post only
if both files have the same settings, blocks and photos.

Each post needs two files with the same name and `id`: `src/constants/posts/en/<id>-<slug>.json` and
`src/constants/posts/ukr/<id>-<slug>.json`. `src/constants/snippets.txt` has a starter template.

- `category` is an id from `src/constants/categories.json`, which has the names in both languages; `hidden: true` keeps a
  post out of the lists.
- `previewPosition` (optional, English file only) is the part of the cover to keep in link previews, e.g. `bottom`. The
  default is the center.
- `date` must be parseable by `Date.parse` (e.g. `Mar 26, 2025`), because posts are sorted by it.
- `sections[].children[]` items have a `type` and `value`, mapped to components in `PostSectionChild.jsx`: `paragraph`
  (HTML), `list` (array of HTML strings), `image` (path), `images` (gallery, array of paths), `youtubeVideo` (embed URL),
  `route` (name of a file in `src/constants/routes/`, which only the editor can create).
- Section ids must be unique within a post, and child ids within their section: they are React keys, and section ids are
  also link anchors.
- Photos live in `photos/`, and paths are relative to it without a leading slash (`brela/route.jpeg`). A missing photo
  fails the build.
- Run `npm run photos:strip-gps` before committing a photo: the repo is public, and the build fails if a used photo
  contains GPS coordinates.
- Text is rendered as raw HTML, so close links with `</a>`.
- No need to resize photos for the site, but every original adds its full size to the repo.

## Dependencies

ESLint stays on v9 because `eslint-plugin-react` doesn't support v10 yet.
