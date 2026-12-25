# ROVETS blog

Personal bilingual (English/Ukrainian) blog. A static React 19 + Vite 8 single-page app in plain JavaScript (JSX, no
TypeScript), with no backend. The GitHub repo is `petroborovets/rovets`; the local folder is named `PeBoBlog`.

## Commands

Vite and React Router need Node 22.22+; `.nvmrc` pins 26. The nvm default on this machine may be older, so run `nvm use`
first (or prefix commands with `nvm exec`).

- `npm run dev`: dev server at http://localhost:5173/rovets/
- `npm run build`: production build into `dist/`
- `npm run lint`: ESLint, fails on any warning

There are no automated tests. Verify a change with lint, build, and a look at the affected pages in the browser.

## Deployment

Every push to `main` runs `.github/workflows/deploy.yml`, which publishes `dist/` straight to GitHub
Pages (Settings > Pages > Source must be "GitHub Actions"). There is deliberately no `gh-pages` branch: malware was
pushed to it in November 2026, so don't recreate it. Work on a branch and don't push to `main` unless asked.

## Architecture

- Routing uses `createBrowserRouter` in `src/App.jsx`, so URLs look like `/rovets/post/8`. The `/rovets` prefix comes
  from the Vite `base` (also the router's `basename`), so routes and links omit it (`/post/8`). It is repeated only in
  `ORIGIN_URL` (`src/constants/pathConstants.js`) and in the redirect for old `/rovets/#/rovets/...` links in `App.jsx`.
- GitHub Pages has no SPA fallback, so a plugin in `vite.config.js` copies `index.html` to a file per route (e.g.
  `post/8.html`). Posts and categories are picked up automatically; add any other new route there too.
- Posts are JSON files loaded with `import.meta.glob`, so a new file is picked up without registering it.
- `LanguageContext` holds the language (`en` or `ukr`), toggled by the flag in the footer. It isn't persisted. UI labels
  are inline ternaries in the components.
- Styling is CSS Modules, one per component, imported as `s`.

## Writing posts

Each post needs two files with the same name and `id`: `src/constants/posts/en/<id>-<slug>.json` and
`src/constants/posts/ukr/<id>-<slug>.json`. `src/constants/snippets.txt` has a starter template.

- `category` is an id from `src/constants/categories.json`; `hidden: true` keeps a post out of the lists.
- `date` must be parseable by `Date.parse` (e.g. `Mar 26, 2025`), because posts are sorted by it.
- `sections[].children[]` items have a `type` and `value`, mapped to components in `PostSectionChild.jsx`: `paragraph`
  (HTML), `list` (array of HTML strings), `image` (path), `images` (gallery of `{original, thumbnail}`), `youtubeVideo`
  (embed URL), `map` (embed URL).
- Section ids must be unique within a post, and child ids within their section: they are React keys, and section ids are
  also link anchors.
- Images live in `public/`. `image` paths are relative to it, but `images` galleries use full
  `https://petroborovets.github.io/rovets/...` URLs, so they only load once the photo is deployed.
- Text is rendered as raw HTML, so close links with `</a>`.
- Resize photos before adding them; `public/` is already about 220 MB.

## Dependencies

ESLint stays on v9 because `eslint-plugin-react` doesn't support v10 yet.
