import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {build} from 'vite'

const ROOT = join(import.meta.dirname, '..')
// Inside node_modules, so that the result finds React there
const OUT_DIR = join(ROOT, 'node_modules/.cache/prerender')

/** Builds the site a second time, for Node, and returns `renderPage` from src/prerender.jsx. */
export async function loadRenderer() {
  await build({
    root: ROOT,
    logLevel: 'warn',
    build: {ssr: 'src/prerender.jsx', outDir: OUT_DIR, emptyOutDir: true, copyPublicDir: false},
  })
  const {renderPage} = await import(pathToFileURL(join(OUT_DIR, 'prerender.js')).href)
  return renderPage
}
