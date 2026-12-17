# ECHO Tech Stack — Locked Choices (verify versions at build)

> Source: "ECHO — Proper High-End Tech Stack" spec. **Technical files may change during build** —
> versions/package names below are locked *intent*, to be confirmed against live Forge/npm docs Day 1.
> ⚠️ items mark claims that need verification (see `06-execution/03-verification-checklist.md`).

## Stack at a glance
| Layer | Choice |
|---|---|
| Language | TypeScript 5.x **strict** (+ `exactOptionalPropertyTypes`, `noUncheckedIndexedAccess`, `noImplicitReturns`, `noFallthroughCasesInSwitch`) |
| Runtime | Atlassian Forge (Node sandbox) |
| Frontend | `@forge/react` 10+ (UI Kit) + React 18 |
| Build | esbuild (backend) + Vite 6 (frontend) |
| Validation | Zod 4.x — every API response / storage read / action input validated at boundary; schema = type (`z.infer`) |
| Testing | Vitest 4.x (+ v8 coverage) |
| UI state | React Query (`@tanstack/query`) + `useProductContext` |
| Lint/format | ESLint 9 + `@typescript-eslint` (`no-explicit-any` = **error**) + Prettier 3 |
| Storage | Forge Storage via **typed wrappers** (no `unknown` escapes the layer) |
| API clients | Native `@forge/api` `fetch` (`api.asUser()`), Zod-typed, typed errors, internal pagination |
| Package mgr / CI | **pnpm** (`.npmrc`: `shamefully-hoist=false`) · GitHub Actions: typecheck → lint → test → build → deploy-dev |

## Layers (rationale in one line each)
1. **TS strict+extras** — no `undefined` smuggled into Storage; array-access safety in pattern loops; path aliases (`@echo/types|api|engine|storage`, bundler resolution).
2. **pnpm** — fast installs, strict isolation, smaller/faster Forge deploys.
3. **esbuild backend / Vite frontend** — sub-second builds, tree-shaking, Forge SDK `external`; Vite HMR + same config drives Vitest. ⚠️ Verify: Forge's own frontend build pipeline vs Vite; `node scripts/build-backend.ts` needs a TS runner (tsx/ts-node) or compiled JS.
4. **@forge/react (UI Kit) over Custom UI** — sandboxing, no hosting, ADS styling, permission-model fit; ECHO needs tables/badges/buttons, not drag-and-drop. ⚠️ Verify component exports exist in v10 (`DynamicTable, Badge, Lozenge, SectionMessage, Button, Spinner, Tag, ProgressBar, useProductContext`) — names/props may differ.
5. **Zod 4** — Jira responses are `any`, Storage is `unknown`; parse at boundary or fail at demo time. Schema drift = compile error.
6. **Vitest 4** — ESM-native, Jest-compatible. Coverage gates: branches 85 / functions 90 / lines 90 over `engine|api|storage`. Pattern engine is a **pure function** `(snapshots) => patterns` — 100% offline-testable. ⚠️ Spec's test table says "5 rules" — now **8 patterns**; update fixtures/thresholds accordingly.
7. **Typed API clients** (`jiraAgile|jiraRest|confluence|teamworkGraph.ts`) — `asUser()`, Zod parse, `ApiError/RateLimitError/NotFoundError`, pagination hidden from callers.
8. **Typed storage wrappers** — `saveSnapshot/getSnapshot/getLastNSnapshots` with Zod parse-on-read + `safeParse` filter/sort/slice. ⚠️ Verify package: spec lists separate `@forge/storage` — confirm whether Storage comes from `@forge/api` in current Forge SDK, and adjust imports/deps.
9. **Typed errors** — `EchoError` base; `ApiError(status)`, `StorageError`, `InsufficientDataError(found,required)`, `RateLimitError(retryAfterMs)`. No `catch (e: any)`.
10. **Retry/backoff** — `withRetry(fn, {maxAttempts:3, baseDelayMs:500})`, exponential, honours `retryAfterMs`.
11. **Structured JSON logging** — `{level,message,timestamp,…ctx}` via `console`; Forge log pipeline picks it up.
12. **Lint/format** — ESLint flat-config rules incl. `no-unsafe-*`, `no-floating-promises`, `strict-boolean-expressions`, `no-console: warn`; Prettier: no-semi, single-quote, trailing-comma all, width 100. ⚠️ ESLint 9 uses `eslint.config.js` (flat), not `.eslintrc.json` as labelled in spec.
13. **CI/CD** — `pnpm install --frozen-lockfile → tsc --noEmit → lint → test --coverage → build`; deploy-dev on `main` only (`forge deploy --environment development`, secrets `FORGE_EMAIL/FORGE_API_TOKEN`). No deploy on red.
14. **Scripts** — `build/build:backend/build:frontend, test/test:watch/test:coverage, lint/lint:fix, format, type-check, forge:deploy(:prod)/tunnel/logs, seed (ts-node src/seed/runSeed.ts ⚠️ runner)`.
15. **Deps (final)** — runtime: `@forge/api, @forge/react ^10, @forge/resolver, @forge/storage⚠️, zod ^4.6`. Dev: `@forge/cli, @types/node ^20, @types/react ^18, eslint ^9 + typescript-eslint ^8, vite ^6 + plugin-react, vitest ^4 + coverage-v8, esbuild ^0.25, prettier ^3, typescript ^5.5`. **Zero other runtime deps** (no lodash/axios/date-fns) — lean native utils.

## Engineering guardrails this stack enforces
- Nothing unvalidated enters the pattern engine; nothing `unknown` leaves storage layer.
- Pattern engine purity = judges/demo reproducibility + full offline test coverage.
- `no-explicit-any: error` — "if it can't be typed, it doesn't ship" (runs on others' Jira data).
- All API calls as-user; typed 403/rate-limit handling feeds the locked edge-case table.
