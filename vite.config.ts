import { fileURLToPath } from 'node:url'

import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Frontend (Forge Custom UI app) lives in static/ as the Vite root.
// Phase 6: aliases mirror tsconfig.frontend paths (@ → src, @types → src/types)
// so schema modules are shared with the backend type layer.
export default defineConfig({
  root: 'static',
  plugins: [react()],
  resolve: {
    alias: {
      '@types': fileURLToPath(new URL('./src/types', import.meta.url)),
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  build: {
    target: 'es2022',
    outDir: 'dist',
    emptyOutDir: true,
    rollupOptions: {
      // @forge/bridge is bundled (Custom UI invoke/view/rovo); @forge/react unused but kept external if referenced.
      external: ['@forge/react'],
    },
  },
})
