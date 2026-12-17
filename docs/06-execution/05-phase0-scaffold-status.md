# Phase 0 — Scaffold Status (implemented in repo root)

Repo: `echo-forge` (workspace `d:\projects\agent\echo`). Spec: user Phase-0 brief (§0.1–0.5).

## Done
- Root: `manifest.yml`, `package.json`, `pnpm-workspace.yaml`, `pnpm-lock.yaml`, `tsconfig.json` + `tsconfig.backend.json` (NodeNext) + `tsconfig.frontend.json` (bundler/type-check), `vite.config.ts` (root `static/`), `vitest.config.ts`, `.gitignore`, `.npmrc`, `README.md`, `.github/workflows/ci.yml`.
- `src/` stubs for all 12 actions + UI resolvers (issuePanel/projectPage/adminPage) + scheduler scanner + types/storage-keys/errors/retry/engine (patternDetector stub, real healthScore).
- `static/` Vite frontend placeholder; `skills/echo/SKILL.md` (`name: echo` = folder, per Forge docs); `tests/` Vitest mirror (engine/storage/utils).

## Verified (Node v24.6.0, pnpm 11.18.0)
- `pnpm install` ✅ (@forge/react 12.6.2, zod 4.6.7, vitest 4.1.12, vite 6.4.6, TS 5.9.3)
- `tsc --noEmit` backend ✅ frontend ✅ (strict + exactOptionalPropertyTypes etc.)
- `vitest run --coverage` ✅ 12/12 tests, engine coverage 100%
- `pnpm build` ✅ esbuild backend (dist) + Vite frontend bundles
- Manifest syntax checked vs live Forge docs via Context7: `action:` (not rovo:action), `scheduledTrigger:`, `rovo:mcp tools:`, `render: native` + resources, handler `path.export`.
- `forge lint` ⚠️ blocked: CLI 16.2 requires Node ^24.22.1+ (local 24.6.0) — rerun after Node patch upgrade; also replace placeholder `app.id`.

## Blocked / pending (explicit)
- `eslint.config.js` + `.prettierrc` creation **blocked by config-protection hook** in authoring env (not circumvented). Lint script exists; `pnpm lint` currently fails "couldn't find eslint.config.js". Create both from `../02-platform/04-echo-tech-stack.md` §12 (ESLint 9 flat config; Prettier no-semi/single-quote) then run `pnpm lint` + `prettier --write`.
- Coverage gates for storage(90)/api(85)/snapshot(80) deferred until those layers exist (Phase-0 vitest config gates engine at 100 only).

## Next phases (per full-scope spec)
1. Types+Zod schemas (§7 storage) → storage wrappers → API clients (Agile/REST/Graph/Confluence)
2. Snapshot builder → pattern engine (8 rules) → resolver index → forecast/health/trend
3. Seeder (rich dataset) → agent/SKILL/MCP wiring → UI panels/admin → scheduler scanner

---

## Phase 1 — Type System & Validation Layer (implemented)

Decision: Phase 1 shapes canonical, merged with full-scope fields patterns/UI need
(`teamName`, `completionTiming`, `distinctExternalBlockerTeamCount`, `trendDetail`, `actionPath`, `managerName`, `ownerAccountId`).

- `src/types/{pattern,snapshot,resolver,config,retro,health,issueIndex}.ts` — Zod schema per shape, types via `z.infer`; barrel in `src/types/index.ts`. `createDefaultTeamConfig` + `DEFAULT_PATTERN_THRESHOLDS` in `config.ts`.
- `src/storage/keys.ts` — added `retroActionsKey`; header documents key→schema map.
- `src/utils/errors.ts` — Phase 1 hierarchy: `EchoError(message,code,context?)`, `ApiError(message,statusCode,endpoint)`, `RateLimitError extends ApiError` (429 fixed), `StorageError(message,key,operation)`, `InsufficientDataError(required,found)`.
- `src/engine/healthScore.ts` — added pure `computeTeamHealth(teamId, patterns, computedAt): HealthScore` (one deduction per active pattern, §13 penalties, Zod-validated); `patternDetector.ts` stub retargeted to `SprintSnapshot[] → DetectedPattern[]`.
- Tests: `tests/types/{fixtures,snapshot,pattern,config,misc}.test.ts` + updated health/patternDetector/keys/errors tests. **Verified: `tsc` backend+frontend ✅, Vitest 30/30 ✅ coverage 100% (engine gate), `pnpm build` ✅. Lint still blocked by missing eslint/prettier config (Phase 0 blocker, unchanged).**
- Out of scope (later phases): storage wrappers, API clients, snapshot builder, pattern rules, seeder, scheduler, UI.
