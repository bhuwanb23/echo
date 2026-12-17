// Backend bundle step: esbuild per-handler bundles (local/CI smoke build).
// Phase 9 decision (user): DEFAULT Forge packaging — `forge deploy` webpack-bundles the
// TS sources in manifest handler paths itself, so this script is NOT the deploy mechanism;
// it exists to prove the backend bundles cleanly with Forge-provided modules external.
// Backend imports only @forge/api (transport), @forge/kvs (storage), @forge/resolver (UI
// resolvers) — @forge/react/@forge/bridge are frontend-only and were dropped as externals.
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
  // Manifest declares app.runtime nodejs24.x; target the smoke build at the same runtime.
  target: 'node24',
  outdir: 'dist',
  external: ['@forge/api', '@forge/resolver', '@forge/kvs'],
  sourcemap: true,
  treeShaking: true,
  logLevel: 'info',
})
