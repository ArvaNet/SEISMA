import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  // Relative base so the build works both at a domain root and under a
  // GitHub Pages project path like /seisma/.
  base: './',
  plugins: [react(), tailwindcss()],
  server: {
    host: true,
    port: 5173,
  },
  build: {
    // three.js is inherently large; this keeps the build report clean.
    chunkSizeWarningLimit: 1600,
  },
})
