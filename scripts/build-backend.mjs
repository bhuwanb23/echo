// Backend bundle step (Phase 0 stub): esbuild per-handler bundles.
// Forge provides @forge/* at runtime, so keep them external.
import { build } from 'esbuild'

const entryPoints = [
  'src/actions/*.ts',
  'src/engine/*.ts',
  'src/scheduled/*.ts',
  'src/ui/*.ts',
]

await build({
  entryPoints,
  bundle: true,
  platform: 'node',
  target: 'node18',
  outdir: 'dist',
  external: ['@forge/api', '@forge/resolver', '@forge/react', '@forge/bridge', '@forge/storage'],
  sourcemap: true,
  treeShaking: true,
  logLevel: 'info',
})
