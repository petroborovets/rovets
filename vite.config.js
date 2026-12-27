import {defineConfig} from 'vite'
import react from '@vitejs/plugin-react'
import editor from './scripts/vite-plugin-editor.js'
import pages from './scripts/vite-plugin-pages.js'
import photos from './scripts/vite-plugin-photos.js'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react(), photos(), pages(), editor()],
  base: "/rovets/"
})
