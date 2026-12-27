import {copyFileSync, mkdirSync, readdirSync, readFileSync} from 'node:fs'
import {dirname, join} from 'node:path'
import {defineConfig} from 'vite'
import react from '@vitejs/plugin-react'
import photos from './scripts/vite-plugin-photos.js'

// GitHub Pages has no SPA fallback: it only serves files that exist. It does serve `post/8.html` for `/post/8`, so
// give every route its own copy of index.html. 404.html lets the app handle any other URL.
// Keep the routes in sync with src/App.jsx.
function githubPagesRoutes() {
  return {
    name: 'github-pages-routes',
    apply: 'build',
    writeBundle({dir}) {
      const posts = readdirSync(join(import.meta.dirname, 'src/constants/posts/en'))
        .filter(file => file.endsWith('.json'))
        .map(file => `post/${parseInt(file)}`)
      const categories = JSON.parse(readFileSync(join(import.meta.dirname, 'src/constants/categories.json'), 'utf8'))
        .categories.map(category => `category/${category.id}`)

      for (const route of ['404', 'about', 'contact', ...posts, ...categories]) {
        const file = join(dir, `${route}.html`)
        mkdirSync(dirname(file), {recursive: true})
        copyFileSync(join(dir, 'index.html'), file)
      }
    },
  }
}

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react(), photos(), githubPagesRoutes()],
  base: "/rovets/"
})
