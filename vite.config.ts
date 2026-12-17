import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Frontend (Forge UI Kit panels) lives in static/ as the Vite root.
// NOTE: verify against Forge frontend build docs — Forge may expect
// its own bundling for @forge/react native-render apps.
export default defineConfig({
  root: 'static',
  plugins: [react()],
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
