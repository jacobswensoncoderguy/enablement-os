import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// base './' so the build works from any sub-path (GitHub Pages, /demo/, etc.)
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  build: { target: 'safari15' },
  test: { environment: 'jsdom' },
} as never)
