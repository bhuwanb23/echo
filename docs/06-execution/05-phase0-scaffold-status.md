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

---

## Phase 2 — API Client Layer (implemented)

All external responses Zod-parsed at the boundary; a `ForgeTransport` seam (`src/api/transport.ts`) is injected into every client function so tests run offline with fakes (no `@forge/api` mocking for client logic). Placeholder `src/api/clients.ts` deleted.

- **Transport** (`src/api/transport.ts`): structural `TransportResponse` seam; `parseRetryAfterMs` (seconds/HTTP-date/garbage→60s), `readJsonOk` (429→`RateLimitError`, other non-2xx→`ApiError`, body-parse failure→`ApiError` with cause), `parseWithSchema` (Zod failure→`ApiError` carrying raw payload + issues in context, §2.1), `paginateJira` (`startAt` loop until `isLast`/empty/repeat).
- **Jira Agile** (`src/api/jiraAgile.ts`): `listBoards`, `listSprints(boardId, {state?})`, `getSprintIssues` (50/page). Backlog/issue-POST skipped per spec §2.1.
- **Jira REST** (`src/api/jiraRest.ts`): `getIssueChangelog` (sparse nullable items), `getIssueDetail`, `getUserDisplayName`.
- **Teamwork Graph** (`src/api/teamworkGraph.ts`): `paginateGraphQuery` cursor loop (`first: 25`/`after`), tolerant `normalizeConnection` (array | edges/pageInfo | single object; bad items filtered), 9 curated queries, `resolveTeamAttribution` — first team or `{unknown / Unknown Team}`, **never throws**. Comment meta returns author/timestamp/count only, never body text.
- **Confluence + ADF** (`src/api/confluence.ts`, `src/api/adfParser.ts`): `getConfluencePage` (`body-format=atlas_doc_format`, storage-format fallback), `listRetroPages` (client-side retro/retrospective title filter); pure `parseRetroActionsFromAdf` — structural walk for a table whose header cell contains "action" (case-insensitive), returns raw strings only (no NLP, no pattern inference).
- **Forge Storage wrapper** (`src/storage/forgeStorage.ts`): `createForgeStorage(client?)` + default `forgeStorage`; all 14 §2.4 methods; keys only via `src/storage/keys.ts`. Reads: missing/Zod-fail/client-throw → structured log + `null` (never throws). Writes: schema-validate first, failures → `StorageError(message, key, operation)`. `getIssueIndex` returns the merged Phase-1 `IssueIndexValue` (supersedes spec's bare `{patternIds, teamId}`).
- **Prereqs from the plan:** `RetroAction.patternId` → `.nullable()` (§2.3 ADF actions start unlinked); `ApiError` optional `context` param merged over `{statusCode, endpoint}`; new `src/utils/logger.ts` (structured JSON); retry ±10% jitter with injectable `random`, `RateLimitError` still sleeps exactly `retryAfterMs`.

### Day-1 verifications (live package surface, this machine)
- `@forge/api` 8.6.1: default export (`import api, { assumeTrustedRoute } from '@forge/api'` — no named `api` export); `api.asUser()` exposes `requestJira`, `requestConfluence`, `requestGraph` **and** `requestTeamworkGraph`. Default transport routes paths via `assumeTrustedRoute`.
- **Graph method ⚠️ UNVERIFIED against a live org:** default transport uses `requestTeamworkGraph`; the choice is isolated in `transport.ts`. Curated-query field names, envelopes (`data.<field>` edges vs array), and cursor argument names in `teamworkGraph.ts` `QUERIES` are tolerant assumptions — verify against a test org before deploy.
- **Storage deviation (verified):** `@forge/storage` 2.0.3 exports no ready `storage` instance (only `GlobalStorage` + adapter factories), and the current docs/package is **`@forge/kvs` 2.1.5** (`kvs.get/set`, stores JSON values natively). Wrapper default client uses `kvs`; `@forge/storage` was removed; `scripts/build-backend.mjs` external is `@forge/kvs`. If storage surface changes again, only `defaultStorageClient` in `forgeStorage.ts` changes. Note `sprintSnapshotKey` is `echo:team:{teamId}:sprint:{sprintId}` (no `:snapshot` suffix) — keys.ts is canonical.
- **Assumptions flagged in code, verify Day 1 on a live org:** `/rest/api/3/user?accountId=…` form for `getUserDisplayName`; story-points field `customfield_10016` in `getSprintIssues`; graph queried above.

### Verified (Phase 2, Node v24.6.0)
- `tsc --noEmit` backend ✅ frontend ✅
- Vitest **82/82** ✅ (17 files), incl. fake-transport/storage suites, default-wiring suites (`vi.mock('@forge/api')`, `vi.mock('@forge/kvs')`), ADF parser, retry jitter bounds
- Coverage gates ✅: `src/api/**` stmts 93.35 / branches 85.56 / funcs 92 / lines 95.52 (gate 85); `src/storage/**` 100% stmts/funcs/lines, branches ≥90 (gate 90); engine stays 100
- `pnpm build` ✅ (esbuild externals include `@forge/kvs`; Vite frontend)
- `pnpm lint` ⚠️ still blocked by pre-existing missing `eslint.config.js`/`.prettierrc` (Phase 0 blocker, unchanged — not claimed passing). `forge lint` still blocked (Node ^24.22.1+ required, placeholder `app.id`).

### Next
Snapshot builder (consumes these clients) → pattern rules → resolver index → seeder → agent/UI wiring.
