import {defineConfig} from 'vite'
import react from '@vitejs/plugin-react'
import editor from './scripts/vite-plugin-editor.js'
import pages from './scripts/vite-plugin-pages.js'
import photos from './scripts/vite-plugin-photos.js'
import routes from './scripts/vite-plugin-routes.js'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react(), photos(), routes(), pages(), editor()],
  base: "/rovets/"
})
