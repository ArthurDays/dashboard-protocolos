import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { viteSingleFile } from 'vite-plugin-singlefile'

// https://vite.dev/config/
// `npm run build:gas` gera dist-gas/index.html com tudo embutido, para colar no Index.html do Apps Script.
export default defineConfig(({ mode }) => mode === 'gas'
  ? { plugins: [react(), viteSingleFile()], build: { outDir: 'dist-gas' } }
  : { plugins: [react()] })
