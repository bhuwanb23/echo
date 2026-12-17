import { fileURLToPath } from 'node:url'

import { defineConfig } from 'vitest/config'

const fromRoot = (p: string): string => fileURLToPath(new URL(p, import.meta.url))

export default defineConfig({
  resolve: {
    alias: {
      '@': fromRoot('./src'),
      '@types': fromRoot('./src/types'),
    },
  },
  test: {
    globals: true,
    environment: 'node',
    include: ['tests/**/*.test.ts', 'src/**/*.test.ts'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'lcov'],
      // Phase 2: api/storage gates activated (Phase 0.5 spec: api 85, storage 90).
      // Snapshot-builder gate (80) arrives with that layer.
      include: ['src/engine/**', 'src/api/**', 'src/storage/**'],
      thresholds: {
        'src/engine/**': {
          branches: 100,
          functions: 100,
          lines: 100,
          statements: 100,
        },
        'src/api/**': {
          branches: 85,
          functions: 85,
          lines: 85,
          statements: 85,
        },
        'src/storage/**': {
          branches: 90,
          functions: 90,
          lines: 90,
          statements: 90,
        },
      },
    },
  },
})
