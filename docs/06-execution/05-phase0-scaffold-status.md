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

---

## Phase 3 — Core Engine Layer (implemented)

All engine modules are pure functions over Phase 1 types + Phase 2 client seams (transport/storage injected); the only I/O is in `buildSnapshot`/`buildResolverIndex` enrichment calls. Engine coverage gate stays **100%** (all metrics met).

- **Prereq deltas:** `jiraAgile.getSprint(boardId, sprintId)` (§3.1 Step 1 had no client fn); `jiraRest` changelog entries now capture `author` (tolerated absent); stored `IssueDetail` gains `labels`/`components` (default `[]`, fed by builder — decision confirmed in plan Q&A; no prod snapshots exist, no migration); new `src/types/forecast.ts` (`SprintForecast`, percent scale 0–100, unlike `completionRate` 0–1).
- **Trend calculator** (`src/engine/trendCalculator.ts`, §3.6): `computeTrend(values, windowSize=4)` — recent-vs-prior window means, ±10% band, prior-0 → `'new'`.
- **Snapshot builder** (`src/engine/snapshotBuilder.ts`, §3.1): `buildSnapshot({teamId, teamName, boardId, sprintId, config}, transport?)` — sprint metadata → paginated issues → per-issue changelog (`statusHistory`, Done transition + author, Sprint-change author) → classification (planned = created < start+24h; completed = done-status AND Done transition ≤ `completeDate ?? endDate`; carried = not completed in a closed sprint; external blocker = `'is blocked by'` link to a different project prefix, assignee via one cached `getIssueDetail` per blocker) → graph enrichment via never-throwing `resolveTeamAttribution` (cached per account) → metrics (velocity per `config.velocityMetric`; `completionRate` = completed/planned clamped to [0,1]; `completionTiming` buckets: early = first third, late = final `lateWindowPercent`, middle between). `persistSnapshot(storage, snapshot)` writes snapshot + minimal issue-index pointers (`patternIds: [], entries: []` — entries need a `patternId`, enriched in a later phase).
- **Pattern detector** ([src/engine/patternDetector.ts](src/engine/patternDetector.ts), §3.2): stub replaced. Signature `detectPatterns(snapshots, config, retroActions = [], detectedAt = now): DetectedPattern[]`; inputs sorted by `startDate` on a copy; every output Zod-parsed. Severity formula per spec (critical ≥ .75 / high ≥ .5 / medium ≥ minSprints/total) except P3 (forced critical), P4 (drop magnitude), P6 (streak length), P8 (distinct-team shaping) as specified. P2 emits separate team-level and individual-level instances; P3 recomputes per-sprint pattern presence for the 2 sprints after the action's sprint; P5 counts sprints where a resolver completed externally-blocked work (via `externalBlockerTeamId` or blocker-record membership); P6 tracks consecutive carry-over pairs (carried in N + planned in N+1, streak = pairs+1).
- **Resolver index** (`src/engine/resolverIndex.ts`, §3.3): decision confirmed in plan Q&A — snapshots-in builder, no storage scan (enumeration belongs to the action phase; the Phase 2 storage seam has no scan). `buildResolverIndex(snapshots, {transport?})` aggregates completed issues (resolver + `completedAt` required), avg resolution days (negative clamped to 0), top-5 labels/components (frequency, alphabetical tie-break), enrichment via `resolveTeamAttribution` + `getUserDisplayName`/`getUserManager` (failures degrade to accountId/null). `matchResolvers` implements the spec scoring (+3/+3/+2/+1/+1, project fetch failures degrade to no-match, deterministic tie-breaks) with the zero-score fallback (5 fastest). Spec input `blockerTeamId` is accepted but unused by the formula — flagged for the action phase.
- **Forecast** (`src/engine/forecast.ts`, §3.5): baseline = mean `completionRate`×100 over last 8; penalties/bonuses per **active** instance; clamp [5, 95]; confidence by snapshot count.
- **Health score** (§3.4): already implemented in Phase 1 (`computeTeamHealth`); Phase 1 tests already cover the spec formula (severity penalties, trend modifiers, clamp, active-only breakdown) — no code change, verified by parity.

### Operationalizations chosen where the spec was ambiguous
Injector identity = first Sprint-field changelog author, fallback reporter · blocker project comparison via issue-key prefix · `completionTiming` bucket boundaries (above) · P5/P8 severity shaping · builder-time empty issue-index entries · forecast percent scale · P4 trend fallback `'worsening'` when <6 snapshots (no prior-3 slope) · resolver `blockerTeamId` input unused.

### Verified (Phase 3, Node v24.6.0)
- `tsc --noEmit` backend ✅ frontend ✅
- Vitest **133/133** ✅ (21 files): trend/forecast/snapshot-builder/detector(22)/resolver suites + updated api (`getSprint`, changelog author) and types (labels/components defaults) tests
- Coverage gates ✅: engine **100%** all metrics; api ≥85 (93.4 stmts / 85.64 branches); storage ≥90
- `pnpm build` ✅ (backend esbuild incl. new engine modules with Forge externals; Vite frontend). Artifacts cleaned after.
- `pnpm lint` ⚠️ still blocked by pre-existing missing `eslint.config.js`/`.prettierrc` (unchanged — not claimed passing). `forge lint` still blocked (Node ^24.22.1+ required, placeholder `app.id`).

### Next
Action/scheduler wiring (who calls build → detect → persist, snapshot enumeration across teams for the resolver builder) → seeder → agent/SKILL/MCP + UI panels.

---

## Phase 4 — Rovo Agent, Actions & Skill (implemented)

All 12 Phase 0 action stubs replaced with Zod-validated handlers (input parsed on entry, output parsed before return) orchestrating the Phase 2 clients + Phase 3 engines + storage. Every action module exports `<Name>InputSchema`/`<Name>OutputSchema` and a `create<Name>Handler(deps?)` factory (injectable storage/transport/clock for tests); the manifest-bound export is the factory wired with defaults. Shared plumbing lives in `src/actions/shared.ts` (payload parsing, string-list coercion, pattern sort, config-or-default, team registry upsert, snapshot enumeration, resolver rebuild, team-name resolution) — outside the coverage gates like other glue.

- **Storage prereqs:** `@forge/kvs` `delete` passthrough (`StorageClient.delete`, `ForgeStorage.deleteKey(key): Promise<boolean>` — true iff a value existed); team registry at `echo:org:teams` (`TeamRegistryEntry[]`, upserted by `configure`/`snapshotSprint`); latest health at `echo:team:{teamId}:health:latest` (powers `getTeamHealth.previousScore`); `TeamHealthComparison` type. Same semantics as Phase 2 (reads null-on-failure, writes `StorageError`).
- **Actions 1–5:** `snapshotSprint` (config-or-default → team-name chain: latest snapshot → scrum-master attribution → teamId fallback → build/persist → register → **best-effort pattern refresh** (enumerate last `config.sprintLookback` sprints, detect, persist latest+history — addition beyond the spec's Action 1 text, needed so `getPatterns` etc. have data) → best-effort resolver rebuild); `getPatterns` (latest or per-sprint history, severity filter, severity → trend → sprintCount sort, default limit 10); `getPatternDetail` (highest-ranked instance wins when duplicates exist, `EchoError NOT_FOUND` otherwise); `findResolver` (lazy index rebuild when absent, stored-manager refresh best-effort for the top result, `matchStrategy: 'scored' | 'fallback'`); `getSprintForecast`.
- **Actions 6–9, 11:** `addRetroAction`; `linkRetroPage` (Confluence ADF → structural tables only, entries appended unlinked by pattern); `getTeamHealth` (trend vs persisted previous score; first call → `stable`/`previousScore: null`); `compareTeams` (max 5 teams, worst-first, registry name with teamId fallback); `configure` (partial merge with nested thresholds, existing config required unless `boardId` supplied, full-schema validated before persist, JSON-string config accepted).
- **Actions 10, 12:** `seedDemoData` is an **explicit Phase 7 stub** — parses `confirm` but always returns `{success: false, 0, 0, 0}` (no silent success; Phase 7 replaces the body). `clearData` (`confirm` gate; `scope: team` deletes config/retro/patterns-latest/history/health/snapshots/issue-index per enumerated issue; `scope: all` sweeps registry teams + resolver index + registry last; count = keys that existed). **Documented limitation:** unregistered teams' stray keys are unreachable (registry is populated by `configure`/`snapshotSprint`).
- **Resolver lifecycle (confirmed decision):** index rebuilt best-effort in `snapshotSprint` **and** lazily in `findResolver` when absent, over snapshots enumerated via `listSprints(boardId)` + `getSnapshot` for every registered team with a config (last 20 sprints).
- **SKILL.md** (`skills/echo/SKILL.md`, §4.1): Persona / Core Verbs (RECALL / REACH / RESPOND) / Response Format (5 lines: pattern + severity badge → evidence → trend arrow → suggested action → action buttons) / Routing / Limitations (structural signals only; never reads descriptions/comments/prose). **Deviation noted in-file:** frontmatter `name: echo` (lowercase, directory-matched per live Forge docs — the spec's `ECHO` would fail platform validation); platform rule wins.
- **Manifest reconciliation (§4.2/§4.3):** all 12 action inputs rewritten to spec (numeric IDs; `patternType`→`patternId` with the 8-type enum in the description; `confluencePageId`→`pageId`; `teamId1/teamId2`→`teamIds`; `blockerTeamName` removed in favour of `requestingTeamId`; `get-sprint-forecast` gains `boardId`; `add-retro-action` drops `ownerName`; `configure` takes a single `config` object; `clear-data`/`seed-demo-data` gain `confirm`). Array inputs (`labels`/`components`/`teamIds`) are declared `type: string` ("comma-separated, or array") with handler-side coercion accepting both — a pragmatic response to manifest input typing that must be re-validated once `forge lint` is unblocked. All 12 descriptions are LLM-style ("Returns … Use this when …"); the 5 MCP-exposed actions carry the §4.3 phrasing (tool descriptions = action descriptions — verified against live Forge docs). `rovo:mcp` tools list and skill dependencies unchanged (already the spec shape).

### Verified (Phase 4, Node v24.6.0)
- `tsc --noEmit` backend ✅ frontend ✅
- Vitest **165/165** ✅ (26 files): +32 tests — per-action suites in `tests/actions/` (fake storage/transport, fixed clock: happy paths against the real Phase 2/3 engines, Zod rejections, snapshot registry/rebuild side effects + failure isolation, resolver lazy rebuild + strategy labels, health trend transitions, configure merge incl. nested thresholds, clearData counts for both scopes, seeder-stub honesty) and storage-additions tests (deleteKey, registry, health round-trips).
- Coverage gates ✅: engine **100%** all metrics; api ≥85 (93.4 stmts / 86.15 branches); storage now **100%** statements. Actions/`shared.ts` ungated by design.
- `pnpm build` ✅ (backend esbuild + Vite frontend). Artifacts cleaned after.
- `pnpm lint` ⚠️ still blocked by pre-existing missing `eslint.config.js`/`.prettierrc` (unchanged — not claimed passing). `forge lint` still blocked (Node ^24.22.1+ required vs local 24.6.0, placeholder `app.id`) — manifest input-type choices (`object`/`string` coercions) unverifiable by CLI until that clears.

### Next
Scheduler scanning (Phase 5: who calls snapshot/pattern refresh on a cadence) → UI panels (Phase 6) → demo seeder implementation behind the `seedDemoData` stub (Phase 7).

---

## Phase 5 — Scheduled Trigger / Sprint Scanner (implemented)

Hourly scanner in [src/scheduled/scanner.ts](src/scheduled/scanner.ts) replacing the Phase 0 stub; manifest already declared the `scheduledTrigger` (verified mapping `src/scheduled/scanner.sprintScanner` — the spec's `avi:scheduler:recurring` is pre-verification naming, **no manifest change**). Factory convention matches the actions (`createScannerHandler(deps?)` with injectable storage/transport/clock/`sleep`); the manifest-bound `sprintScanner` wires production defaults.

- **Enumeration (decision):** spec §5.1's `echo:config:*` pattern scan is impossible (storage has no scan — `kvs.query` needs indexed entities). Teams come from the Phase 4 registry (`echo:org:teams`); each entry's config is loaded and skipped when missing or `enabled: false` (both fields already existed — no schema change).
- **Sprint boundary (§5.2):** `listSprints(boardId, {state: 'closed'})`; latest valid `completeDate` wins; in-window iff `ts > now - 90_000_000` (25h = 24h + 1h slack, strict boundary). Missing/unparseable `completeDate` ignored. **Idempotency:** an existing snapshot for that sprint skips the team — this is what makes the 25h overlap safe across hourly runs; sprints older than the window are never backfilled (out of scope).
- **Pipeline reuse:** a newly closed sprint invokes the Phase 4 `snapshotSprint` handler in-process (build + persist, pattern refresh over `sprintLookback`, resolver rebuild), then the `teamHealth` handler (persists latest health with previous-score trend) — no duplicated pipeline logic. Per-team failures are caught, logged with context, and never stop later teams; `sleep(500)` between team iterations (injectable; tests record calls).
- **Step j proactive notification (research outcome):** verified against live Forge docs (Context7, Dec 2026) — **no backend send mechanism exists**. `rovo.open` (`@forge/bridge`) is a UI API requiring a live user session, and scheduled functions run with `principal: undefined`; the in-app notifications guidance covers UI background scripts, not scheduled sends. So the fallback stub shipped: `buildRespondNotification` (pure, exported) composes the RESPOND payload (health, active-pattern summary, forecast) addressed to `config.scrumMasterAccountId`; the scanner logs it (`echo.proactive.respond`) and persists a `NotificationRecord` at `echo:team:{teamId}:notification:latest` (new type in `src/types/notification.ts`, new key + `getLatestNotification/setLatestNotification` on `ForgeStorage`). Null Scrum Master → logged skip, nothing persisted. Delivery is best-effort isolated — notification failures never fail the scan. A Phase 6 UI surface could later deliver the record (e.g. `rovo.open` with the stored message as prompt).

### Verified (Phase 5, Node v24.6.0)
- `tsc --noEmit` backend ✅ frontend ✅
- Vitest **177/177** ✅ (27 files): +12 tests — boundary helper (max-selection, strict 25h edge ±1ms, null/invalid dates), empty-registry early exit, missing/disabled skips, out-of-window skip, snapshot-exists skip with zero build calls, happy path (snapshot + health + resolver index + notification record persisted), null-Scrum-Master skip, failure isolation across teams, inter-team `sleep(500)`; plus notification storage round-trip/corrupt→null.
- Coverage gates ✅: engine **100%**; api ≥85 (93.4 stmts / 86.15 branches); storage **100%** stmts. `src/scheduled/**` ungated like actions.
- `pnpm build` ✅. Artifacts cleaned after.
- `pnpm lint` ⚠️ still blocked by pre-existing missing `eslint.config.js`/`.prettierrc` (unchanged — not claimed passing). `forge lint` still blocked (Node ^24.22.1+ required vs local 24.6.0, placeholder `app.id`).

### Next
UI panels (Phase 6 — including a possible delivery surface for the persisted notification record) → demo seeder implementation behind the `seedDemoData` stub (Phase 7).

---

## Phase 6 — UI Layer / Custom UI (implemented)

Decision (confirmed in plan Q&A): **Custom UI on the Phase 0 scaffold**, not Forge UI Kit (deprecated; `@forge/ui-kit` not installed). One React app in [static/src/](static/src/) serves all three surfaces, routed by Forge context; the spec's UI Kit component list became hand-built equivalents in `static/src/components/ui.tsx` + `styles.css`. New dependency: `@forge/bridge` (installed; bundled by Vite — removed from rollup externals; `resolve.alias` in [vite.config.ts](vite.config.ts) mirrors the tsconfig `@`/`@types` paths so frontend schemas reuse backend type modules).

- **Invoke contract (verified vs live Forge docs, Context7):** frontend `invoke(functionKey, payload)` ↔ backend `@forge/resolver` definitions; one function module exposes many keys. In the installed `@forge/resolver` 2.0.2 the `Resolver` class default export doesn't typecheck under NodeNext from our side, so resolvers use the named **`makeResolver({key: handler})`** helper — manifest unchanged (verified `src/ui/{issuePanel,projectPage,adminPage}.<name>` handlers already declared). Context: `view.getContext()` from the bridge; shape varies by module, parsed defensively in `static/src/lib/context.ts` (moduleKey/extension fallbacks) and route-derived (unit-tested).
- **Issue-index enrichment (new backend prereq):** `enrichIssueIndex` in [src/actions/shared.ts](src/actions/shared.ts), called best-effort in `snapshotSprint` after detection (scanner inherits it). Structural role→pattern mapping gated on the pattern being **active**: carried→`carry-over-cascade`, injected→`chronic-scope-injection`, blocked-issue/blocker→`recurring-external-blocker`, completed-in-late-window→`late-completion-clustering`. Sprint rows replaced, `patternIds` unioned. Velocity-decay/bottleneck/retro/dependency patterns have no single-issue role → no badges (documented limitation). Engine untouched.
- **Scanner status (new):** `ScannerStatus{lastRunAt, teamsProcessed, snapshotsCreated, patternsDetected}` persisted every run at `echo:org:scanner-status` (+ storage methods); `patternsDetected` = active-pattern count summed over teams snapshotted that run.
- **Resolvers** ([src/ui/](src/ui/), factories over injected deps delegating to the Phase 4 action factories — same in-process pattern as the scanner):
  - `issuePanel.getIssueBadges` — index join vs latest active patterns; empty → `{badges: []}` → panel renders nothing.
  - `projectPage.getDashboard` — **auto-resolve:** context `projectKey` → `listBoards` match → `boardId` → registry team whose config matches; explicit switcher `teamId` wins; no match → `{teamId: null, teams}` picker payload. Returns health (via `teamHealth` handler: trend + previousScore), sorted patterns, forecast, last-8 velocity (now incl. `sprintId`), retro actions, latest notification. `findResolverForPattern` derives labels/components/projectKey from the latest snapshot's blocked issues (frequency-sorted, top 3) and delegates. `addRetroAction`/`linkRetroPage`/`compareTeams` straight delegates.
  - `adminPage` — `listBoards`, `getAdminState` (configs + scanner status), `configureTeam` (teamId from projectKey slug `hor`, fallback `board-{id}`), `seedDemoData`/`clearData` delegates.
- **Frontend views:** IssuePanel (badge + "Seen in N of last M sprints"; View Pattern → `rovo.open` prompt — no reliable project-page deep-link base in context, agent route is the dependable path); ProjectPage (health widget with band colors/arrow/delta, expandable patterns table with Details/Find Resolver (blocker patterns)/Add Retro modals, velocity bars, forecast panel, retro tracker with derived status — resolved→Followed Through, unresolved+still-active→Violated, else Pending — Link Retro Page modal, Compare Teams worst-first; notification banner with Open-in-Rovo); AdminPage (discovery checkboxes→enable, per-team config incl. threshold inputs, demo controls with honest Phase 7 stub messaging, clear-all confirmation, scanner status).
- **Deviations noted:** UI Kit names → hand-built components; sprint lookback **4–12** (Zod schema) vs spec text 4–20; Compare Teams **not role-gated** (no reliable role signal in context — visible to all page viewers); no DOM/component render tests (no jsdom environment — pure helpers + resolvers tested instead).

### Verified (Phase 6, Node v24.6.0)
- `tsc --noEmit` backend ✅ frontend ✅
- Vitest **213/213** ✅ (32 files): +36 tests — enrichment role mapping/active-gating/merge semantics, badge join + empty cases, dashboard auto-resolve/override/picker, resolver-input derivation, retro/compare delegates, admin boards/state/configure slug/seed-stub/clear, scanner-status persistence + storage round-trip, frontend pure helpers (8-pattern meta completeness, health bands, retro status, context parsing/routing).
- Coverage gates ✅: engine **100%** (untouched); api ≥85 (93.4 stmts); storage **100%** stmts. Resolvers/frontend ungated by design (like actions).
- `pnpm build` ✅ (backend esbuild incl. resolvers; Vite frontend bundles `@forge/bridge` + shared Zod schemas). Artifacts cleaned after.
- `pnpm lint` ⚠️ still blocked by pre-existing missing `eslint.config.js`/`.prettierrc` (unchanged — not claimed passing). `forge lint` still blocked (Node ^24.22.1+ required vs local 24.6.0, placeholder `app.id`) — Custom UI invoke wiring is docs-verified but **not CLI/live-verified**.

### Next
Demo seeder implementation behind the `seedDemoData` stub (Phase 7) — the admin Seed button already surfaces counts honestly once it lands.

---

## Phase 7 — Demo Seeder (implemented) — MVP roadmap complete (Phases 0–7)

The `seedDemoData` stub is now a real seeder: deterministic, API-free, storage-only. Pure builders in [src/demo/seedData.ts](src/demo/seedData.ts) (fixed anchor calendar Sprint 38–45 ending 2026-12-15, index-cycled pools, no randomness) craft 3 teams × 8 sprints; the handler in [src/actions/seedDemo.ts](src/actions/seedDemo.ts) writes through the production `ForgeStorage` wrapper and never touches the transport (proven in tests with a throwing fake transport). Patterns are produced by the **real `detectPatterns`** over the synthetic snapshots (user decision) — per-sprint prefixes feed `patterns:history:{sprintId}`, the full run feeds `patterns:latest`; `enrichIssueIndex` and `computeTeamHealth` run per sprint/team exactly as in production. The org resolver index is **hand-authored** (10 records) because the production builder enriches via Graph APIs and §7.1 forbids API calls.

- **Horizon Squad** (board 101): completion rates exactly `[.88,.85,.82,.78,.75,.71,.68,.64]`; Auth blocks in **6 of 8** sprints (tuned from §7.1's 5 so the ratio reaches critical; Dana Reyes `dana-001` resolves the blocked issues → P5 critical); Alex Chen (`alex-001`, Product) injects in 6 of 8 (team + individual P2 instances); retro action at Sprint 43 with Auth blocking in 44+45 → P3 critical; `PROJ-142` carried Sprints 41–45 (the one key outside the `HORIZ-` range, per §7.3) → P6; Sprints 41–44 ≥60% late completions → P7 high; Sprint 42 blocked by 4 teams + Sprint 44 by 3 → P8 high. **All 8 patterns fire** — verified by test against stored latest patterns.
- **Computed-severity deviations from §7.1 narrative (detector thresholds win):** velocity-decay computes **medium** (last-3 drop 7pts; critical needs >20) and carry-over computes **high** (5-sprint streak; critical needs 6). P1/P2/P3/P5 critical, P7/P8 high as specified.
- **Auth Squad** (board 102): Dana sole resolver of Payments-blocked work in 7 of 8 → bottleneck-person instance (+ recurring-blocker from Payments). Health is engine-computed from those patterns, not the narrative 44/100.
- **Falcon Squad** (board 103): high stable completion, no blockers/injectors → detector finds nothing (compare-teams contrast + REACH source). Ravi Sharma (`ravi-001`): 3 resolved FALC payments issues, avg 1.2 days — `matchResolvers` ranks him first for a Payments query (test-verified).
- Returns `{success: true, teamsSeeded: 3, sprintsSeeded: 24, patternsGenerated: 11}` (9 Horizon + 2 Auth + 0 Falcon instances). `confirm: false` keeps the honest-zeros path. **Idempotent:** re-seeding overwrites the same keys (test-verified deep-equal); non-demo teams untouched. Admin seed copy updated from stub honesty text to neutral demo description.

### Verified (Phase 7, Node v24.6.0)
- `tsc --noEmit` backend ✅ frontend ✅
- Vitest **221/221** ✅ (33 files): confirm gate (storage untouched + zero transport calls on a throwing fake), 24 snapshots/configs/registry/retro/health persisted, detector proof (all 8 patternIds on Horizon with computed severities; Dana bottleneck on Auth), issue-index linkage (`PROJ-142` carry-over, blocked-issue entries), Ravi-first resolver ranking, exact idempotency across re-seeds. Phase 4 stub tests in `admin.test.ts` + Phase 6 admin delegate test updated to the real seeder.
- Coverage gates ✅: engine **100%** (detector exercised, not modified); api ≥85 (93.4 stmts); storage **100%** stmts. `src/demo/**` ungated like actions.
- `pnpm build` ✅. Artifacts cleaned after.
- `pnpm lint` ⚠️ still blocked by pre-existing missing `eslint.config.js`/`.prettierrc` (unchanged — not claimed passing). `forge lint`/`forge deploy` still blocked (Node ^24.22.1+ required vs local 24.6.0, placeholder `app.id`) — the full demo path (seed → scanner → agent) is test-verified but not live-verified.

### Next
Nothing in the MVP roadmap remains. Remaining before submission: create `eslint.config.js`/`.prettierrc`, run `forge lint` + deploy with a real `app.id` on Node ^24.22.1+, and live-verify the three documented transport assumptions (Teamwork Graph method/envelopes, `?accountId=` user endpoint, story-points field id) plus Custom UI invoke wiring.

---

## Phase 8 — Testing audit + gap-fill (implemented; test-only, zero production changes)

Audit of every §8.1–§8.5 case against the suites accumulated in Phases 1–7. Most cases already existed (the coverage gates have required engine 100% / api ≥85% / storage ≥90% since Phase 3); this phase added **13 explicit cases** for the gaps and re-proved the gates. No production code was touched — no gap-fill exposed a bug.

### Case matrix (existing → added)
- **§8.1 Pattern engine:** empty input ✓, purity ✓; P1 tiers incl. 2/8 no-fire ✓; P3 fire/no-fire/ownerless ✓; P4 tiers/fallback ✓; P5 below-threshold ✓; P6 streak tiers/resets ✓ (reset case = pairs<2 no-fire); P7 60% boundary ✓; P8 tiers ✓; trend `new` at detector level ✓ (P1 tiers test). **Added:** empty blocker/injector fields fire nothing; 8/8-maximum critical for P1, P2 (team+individual), P5, P7; P2 one-below-minimum no-fire; P5 trend-`new` dedicated case.
- **§8.2 Health:** zero→100 ✓, combined penalties/trend modifiers ✓. **Added exact §8.2 numbers:** one critical → **80**, critical+worsening → **77**, 8×critical+worsening → **0 clamped**, improving medium → **96**. **Deviation (user decision):** §8.2's "improving → 102→100" contradicts locked §13 (severity penalty + trend modifier: 100−6+2=96) — tests encode §13, engine unchanged; discrepancy recorded in the test comment.
- **§8.3 Storage:** missing→null ✓, wrong-schema→null ✓, round-trips for every method incl. resolver index/issue index/retro/health/notification/scanner-status ✓ (audited, none missing). **Added:** raw invalid-JSON string value → null + structured warn asserted via console spy (reads log-and-null by design; `StorageError` is write-only, already asserted).
- **§8.4 API:** 429 + exact `retryAfterMs` ✓, HTTP-date/missing header ✓, malformed JSON ✓, pagination (isLast + empty-page stop) ✓, retry-then-success ✓, `@forge/api` wiring via `vi.mock` in defaultTransport ✓. **Added:** explicit **404 → `ApiError` with `statusCode: 404`** (previously only 503 exercised the path). **Deviation (user decision):** §8.4 prescribes `vi.mock('@forge/api')` suites; kept the Phase 2 transport-seam architecture instead — equivalent coverage at the seam plus the existing mock-based wiring suite, no duplicated tests.
- **§8.5 Snapshot builder:** 0-issue sprint ✓, mixed classification ✓, blocked-by cross-project `externalBlockerAccountId` ✓, injected list ✓. **Added:** all-planned-completed → `completionRate` exactly **1.0**, and an issue created exactly **start+2d** classified injected (dedicated mini-transport test). Builder sits inside the engine gate, so its effective target stays **100%**, above §8.5's 80%.

### Verified (Phase 8, Node v24.6.0)
- `tsc --noEmit` backend ✅ frontend ✅
- Vitest **234/234** ✅ (33 files; +13 this phase: 7 detector, 3 health, 1 storage, 1 transport, 1 builder)
- Coverage gates ✅: engine **100%** all metrics; api **93.4% stmts / 86.15% branches** (gate ≥85); storage **100% stmts / 94.11% branches** (gate ≥90)
- `pnpm build` ✅. Artifacts cleaned after.
- `pnpm lint` ⚠️ still blocked by pre-existing missing `eslint.config.js`/`.prettierrc` (unchanged — not claimed passing). `forge lint` still blocked (Node ^24.22.1+ required vs local 24.6.0, placeholder `app.id`).

### Next
Submission prep only: `eslint.config.js`/`.prettierrc`, `forge lint` + deploy with a real `app.id` on Node ^24.22.1+, live-verify transport assumptions + Custom UI invoke wiring (unchanged from Phase 7's Next).

---

## Phase 9 — Build, Deploy & Environment (alignment done; deploy blocked on user prereqs)

Goal: align the build to spec §9.1/§9.2 intent, verify manifest handler/resource paths against live Forge deploy expectations, then `forge lint` + deploy to staging. **Packaging decision (user): DEFAULT CLI bundling** — verified vs live Forge docs (Context7 `/websites/developer_atlassian_platform_forge`): by default the Forge CLI compiles/bundles function TS sources at deploy time, so manifest handlers stay `src/...` and no `app.package` block is needed. (The alternative — Preview *manual packaging* `app.package: {bundler: manual@2026, path: dist}` with handler paths resolving to pre-built JS — was rejected for this phase: it is a Preview API and only `forge lint` could prove the path rewriting, which is itself prereq-blocked. Revisit if deploy size/upload ever demands it.) Spec §9.1's esbuild-with-externals remains as the local/CI smoke build, not the deploy mechanism — a documented deviation from the spec's literal mechanism, matching its intent (Forge-provided `@forge/*` never bundled).

### Research findings (live docs)
- **Handlers:** default packaging consumes TS handler paths (`src/actions/snapshot.snapshotSprint` etc.) and bundles internally — current manifest `function:` section (16 handlers: 12 actions, scanner, 3 UI resolvers) is correct as-is. Manual packaging would instead require `<package.path>/<path>.js` per handler.
- **Custom UI resources:** `resources[].path` must point at the **built** output containing `index.html` (docs examples: `static/<key>/build`). Ours pointed at the `static/` source root — **wrong for deploy**.
- **Runtime:** docs example `app.runtime: {name: nodejs24.x, memoryMB: 256, architecture: arm64}` matches our manifest already (Phase 0) ✅.

### Alignment changes made
- [manifest.yml](manifest.yml): `resources.main.path` `static` → **`static/dist`** (the Vite `outDir`; verified `static/dist/index.html` exists after `pnpm build`). Header comment records the default-packaging decision. Handler paths unchanged (proven correct for default packaging); `vite.config.ts` unchanged (`@forge/react` stays external per §9.2 intent; `@forge/bridge` bundled since Phase 6) — manifest follows the build, not vice versa.
- [scripts/build-backend.mjs](scripts/build-backend.mjs): externals trimmed to exactly what the backend imports — **`@forge/api`, `@forge/resolver`, `@forge/kvs`** (verified by grep over `src/`: `@forge/react`/`@forge/bridge` are frontend-only and dropped; spec's `@forge/storage` stays excluded — codebase uses `@forge/kvs`, Phase 2 deviation). Target `node18` → **`node24`** to match the declared `nodejs24.x` runtime (esbuild accepted it; build green).

### §9.4 no-secrets audit
Grep over `src/` and `static/src/` for `process.env`, API keys, secrets, passwords, bearer tokens: **no matches**. All Jira/Confluence access goes through `api.asUser()` in the transport seam; storage through `@forge/kvs` — no credentials in code. ✅

### Verified (Phase 9, Node v24.6.0)
- `tsc --noEmit` backend ✅ frontend ✅
- Vitest **234/234** ✅ (33 files). Coverage gates ✅: engine **100%** (lcov lines 539/539; threshold-enforced run exit 0); api **93.4% stmts / 86.15% branches** (gate ≥85); storage **100% stmts / 94.11% branches** (gate ≥90).
- `pnpm build` ✅ — backend smoke bundles emit `dist/{actions,ui,scheduled,engine}` (23 JS files incl. maps); frontend emits `static/dist/index.html` + assets. **Every one of the 16 manifest handlers resolves**: TS file exists with the named export ✓, smoke `dist/` JS counterpart present ✓; resource path `static/dist` contains built `index.html` ✓. Artifacts (`dist/`, `static/dist/`, `coverage/`, capture files) cleaned after.
- `pnpm lint` ⚠️ still blocked by pre-existing missing `eslint.config.js`/`.prettierrc` (unchanged — not claimed passing).

### Deploy runbook + outcome (NOT executed — prereqs unmet)
`forge lint` was attempted and fails immediately on the environment, before any manifest validation:
```
Error: Unsupported Node.js version. The CLI requires Node.js ^22.23.4 || ^24.22.1 || >=26.12.1, but you're using Node.js v24.6.0.
```
User-performed prereqs, then execute in order:
1. **Node ≥24.22.1** (or ^22.23.4 / ≥26.12.1): upgrade via nvm/fnm or the nodejs.org installer; confirm `node --version` and `pnpm exec forge --version`.
2. **Real `app.id`**: `forge login`, register/create the app under your Atlassian account, and paste the issued id over the `REPLACE_WITH_FORGE_APP_ID` placeholder in [manifest.yml](manifest.yml) (never guess an id). Ensure the account has a Dev/Test site for the staging environment.
3. `pnpm build` (resource path now requires `static/dist/` to exist at deploy time).
4. `pnpm exec forge lint` → fix findings (manifest issues only; report rather than force).
5. `pnpm exec forge deploy --environment staging` (equivalently `pnpm forge:deploy` after editing, or add `--environment staging`).
6. Smoke: install into the Dev/Test site → AdminPage → **Seed Demo Data** (confirm) → ask ECHO a pattern question (RECALL) and a resolver question (REACH) → wait for / observe the hourly scanner (status on AdminPage) → IssuePanel badges on a seeded issue.
7. Dev loop (optional): `pnpm forge:tunnel` — note tunnel needs the same prereqs and a deployed/`forge install`ed app context.
8. **Production** (`forge deploy --environment production`, Marketplace listing): documented here only — **not executed** without a separate explicit go.

### Next
User prereqs (Node upgrade + real `app.id`) → runbook steps 3–6 above → live-verify the three documented transport assumptions (Teamwork Graph method/envelopes, `?accountId=` user endpoint, story-points field id) + Custom UI invoke wiring against a real site. `eslint.config.js`/`.prettierrc` creation (tech-stack §12) remains outstanding.

---

## Phase 10 — Marketplace Listing (pack complete; screenshots are labelled mockups pending real deploy)

New pack in [`docs/07-marketplace/`](../07-marketplace/01-listing-content.md): listing content ([01-listing-content.md](../07-marketplace/01-listing-content.md)), compatibility + privacy/security declarations ([02-compatibility-privacy.md](../07-marketplace/02-compatibility-privacy.md)), and `assets/` (logo + 3 screenshots + HTML sources in `assets/mockups-src/`). **Zero production code changes** (git status: only the new docs tree). User decisions: honest privacy declaration (listing-only), mockup assets generated now from demo data, GitHub URLs.

- **§10.1 content:** name ECHO; tagline as spec; short description **132/160 chars** (verified); long description in spec order — problem → how ECHO works (structural snapshots, deterministic detection) → the 8 patterns (UI names/emoji from `patternMeta.ts`) → RECALL/REACH/RESPOND → compatibility pointer. Support URL `https://github.com/bhuwanb23/echo/issues`, docs URL `https://github.com/bhuwanb23/echo/blob/main/README.md` (remote + root README verified to exist).
- **§10.2 compatibility:** as spec — Jira Software Cloud ✅, Jira Work Management ❌ (no sprint/board model), Confluence Cloud ✅ retro-page only, Data Center ❌ (Forge is Cloud-only).
- **§10.3 privacy — three corrections to the draft text (honest declaration):** written from the implemented schemas, the draft was inaccurate where (1) issue **summary (title) is stored** (`IssueDetail.summary`, used in pattern evidence/issue index), (2) retro **actionText is stored** (user-entered + Confluence-imported — the feature's core record), (3) resolver records are **keyed by accountId + displayName/managerName**, not anonymous (REACH must name an escalation contact). Declaration lists exactly what's stored (issue key+summary, account ids, status history, labels/components, comment *count* only, retro text, resolver aggregates, config/health/notification/scanner state), what's not (descriptions, comment text, page bodies), Forge Storage region-local, no calls outside Atlassian APIs, no secrets/`process.env` (Phase 9 audit), and admin deletion via `clear-data`. Internal correction note kept in the doc, marked do-not-paste.
- **Assets (generated via HTML→Playwright PNG, sources kept for reproducibility):** `logo-512.png` **512×512** (pulse-dot + echo rings on Atlassian blue gradient); `screenshots/01-issue-panel-badge.png` 1000×620 (PROJ-142, "📦 Carry-Over — Seen in 5 of last 8 sprints — View Pattern", real component copy); `02-project-page-patterns.png` 1240×900 (Horizon: 9 active patterns with spec severities, health band, Sprint 38–45 completion 88%→64%); `03-rovo-conversation.png` 960×760 (RECALL answer leading with evidence, ending in an action path). All populated from Phase 7 demo data (Horizon rates/patterns, PROJ-142 carry streak, Auth/Dana, Alex injections).
- **Mockup honesty:** real captures still require the Phase 9 staging deploy (Node ≥24.22.1 + real `app.id` — unchanged blockers). Listing doc carries explicit replacement steps: after deploy + demo seed, re-capture the same 3 surfaces at the same filenames, then submit. Mockups are labelled as mockups in both docs — not represented as live screenshots.

### Verified (Phase 10)
- Asset dimensions measured: logo 512×512 (78 KB); screenshots 1000×620 / 1240×900 / 960×760 ✅; all 4 visually QA'd (bars on #2 bottom-aligned after one CSS fix + re-render).
- Short description 132 chars ≤ 160 ✅. `git status` shows only `docs/07-marketplace/` added — no production/test files touched, so no gate re-run needed (Phase 9 gates stand: 234/234, engine 100%).
- `pnpm lint` ⚠️ still blocked by missing `eslint.config.js`/`.prettierrc` (unchanged). Marketplace submission itself is **not executed** — it needs the deployed app (Phase 9 prereqs) + real screenshots.

### Next
Phase 9 prereqs → staging deploy + demo seed → replace the 3 mockups with real captures (same filenames) → `forge lint` findings pass → Marketplace submission (listing pack in `docs/07-marketplace/` is paste-ready). Live-verify transport assumptions + Custom UI invoke wiring during the same deploy.
