import { defineConfig } from 'vite'

export default defineConfig({
  base: './',
  build: { assetsInlineLimit: Number.MAX_SAFE_INTEGER, chunkSizeWarningLimit: 4000 },
})
