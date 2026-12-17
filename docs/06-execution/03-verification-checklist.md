# Verification Checklist — Do These First (Day 1)

> Each item exists because a claim in the research conversations was flagged unverified.
> Tick, date, and record results in `../appendix/source-notes.md`.

## Competition (white-space claims)
- [ ] Open the Codegeist 2026 Devpost project gallery; search: `blast`, `radius`, `signal`, `notification`, `triage`, `tempo`, `drift`, `goal`, `handoff`, `stale`.
- [ ] GitHub search (Codegeist 2026 topic/recent repos): same terms; skim for notification-triage or sprint-drift entries.
- [ ] Confirm/refute: 8+ blast-radius repos; a competing "Handoff Brief"; any Signal-like entry.
- [ ] Decide category (Software vs Business Teams) based on observed crowd.

## Platform (build feasibility)
- [ ] Confirm Teamwork Graph **curated queries** status (Preview vs EAP) in current Atlassian Forge docs/changelog.
- [ ] Test at least 3 needed curated queries on a free/test org (`atlassianUserAssignedJiraWorkItems`, `teamworkGraph_teamUsers`, `jiraWorkItemComments`).
- [ ] Confirm exact scope strings per object type; note the 25-row paging behaviour live.
- [ ] Confirm Forge module syntax: `rovo:agent`, `rovo:skill` (SKILL.md rules), single `rovo:mcp`, `app.rovo` requirement.
- [ ] Spike: fetch a user's notifications/activity through an action. **This is the Signal go/no-go gate.**

## ECHO-specific (Passes 5–6 — CLARITY lesson applied)
- [ ] Devpost/GitHub searches: `memory`, `chronicle`, `echo`, `cross-sprint`, `recurring`, `pattern`, `retro` — hunt for ECHO/Chronicle competitors before claiming white space.
- [ ] Verify the 6 reported CLARITY neighbours (Atlassian Telemetry, TriageMate, TriagePilot, Sprint Coach, Sprint Doctor, Sprint Sentinel); note exact overlaps + your differentiator sentence.
- [ ] **History spike:** can ≥3 closed sprints be backfilled (scope diff, injections+actor, blockers+resolver, velocity) via Jira REST/changelog on a test org? (ECHO go/no-go, Day 1.)
- [ ] Forge Storage: confirm limits/API for per-installation snapshot persistence; confirm sprint-close trigger availability (event vs scheduled/manual).
- [ ] Decide retro-action capture (structured fields) — no free-text NLP parsing.

## ECHO v2 / Recall-Reach (Passes 7–8)
- [ ] Search Devpost/GitHub: `precedent`, `decisio`, `decision memory`, `once bitten`, `contextheal`, `sprint autopsy`, `release memory` — verify the reported memory crowd + exact differentiators.
- [ ] Confirm NO cross-sprint-pattern / org-resolver-network entry exists (search: `groundhog`, `recurring blocker`, `resolver network`, `cross-sprint`).
- [ ] Forge Storage: confirm key limits + query/index patterns for `echo:team:{teamId}:sprint:{sprintId}` and `echo:org:resolver:{teamId}` aggregates.
- [ ] Confirm structural fields live: comment counts/authors/@mentions, assignee-at-resolution, added-to-sprint dates (Day-1 spike extend).
- [ ] Decide seed-demo-data approach (labelled synthetic snapshots button) vs REST backfill — honesty labelling required.

## Locked-spec verification (Pass 9 — §7/§10/§12/§16 claims)
- [ ] Verify every Jira Agile/REST endpoint + Teamwork Graph query string in `locked/04-api-actions-mcp.md` against live Forge/Atlassian docs.
- [ ] Verify Forge scopes (§12 list) — exact strings, least-privilege justification for `read:graph:*`.
- [ ] Verify Forge Storage: per-value size limit (32KB?), `storage.query().where()` prefix-scan syntax, key naming rules.
- [ ] Verify scheduled trigger (`weekly` interval + handler) support/limits; else implement locked on-demand fallback prompt.
- [ ] Verify `rovo:mcp` action exposure syntax (single module) + SKILL.md folder/name rule.
- [ ] Re-run Innovation search (locked §13 claims "verified Dec 17, 2026") — log dated Devpost/GitHub results; update `appendix/source-notes.md`.

## Full-scope additions (Pass 10 — verify new surfaces)
- [ ] UI Kit modules: `jira:issuePanel` / `jira:projectPage` / `jira:adminPage` syntax + resolver/resource wiring in current Forge docs.
- [ ] Confluence REST v2 ADF fetch + table-node parsing approach; `read:confluence-content.all` + `write:jira-work` scope justification/review risk.
- [ ] Single-key org resolver index (`echo:org:resolver-index`) size growth vs per-team keys — measure with seeded data; split if needed.
- [ ] Scheduler: reconcile daily logic vs manifest interval; confirm hourly/daily scheduled handler limits + cost.
- [ ] Reconcile severity thresholds (Flow B vs §13) into one constants file (`utils/constants.ts`) before coding patterns.
- [ ] Admin config storage (`echo:config:*`) query performance under `storage.query().where(startsWith)`.

## Tech-stack verification (Pass 11 — `../02-platform/04-echo-tech-stack.md`)
- [ ] `@forge/react` latest major + exported components (`DynamicTable` etc.) and `useProductContext` API; confirm Vite vs Forge-native frontend build for UI Kit.
- [ ] Storage import path: `@forge/storage` package vs `storage` from `@forge/api` in current SDK; fix deps accordingly.
- [ ] ESLint 9 flat config (`eslint.config.js`) + `@typescript-eslint` v8 rule names.
- [ ] Versions exist/install: Zod ^4.6, Vitest ^4.1, Vite ^6, esbuild ^0.25, TS ^5.5 — pin exact working set in `package.json` Day 1.
- [ ] TS script runners: `build:backend`/`seed` via tsx/ts-node (node can't run `.ts` directly).
- [ ] Update Vitest pattern tests 5→8 patterns; keep engine pure-function boundary.

## Evidence hygiene (before quoting anything externally)
- [ ] Re-verify: 23-min recovery (UC Irvine); 21%/14% (Bloomfire/HBR); $47–50K/dev/yr; $500K–2M/yr docs cost; 28d→3–5d onboarding.
- [ ] Re-verify previous-winner titles/years (2022–2025) if cited in submission or video.
- [ ] Replace every unverified figure in public copy with a checked primary source or drop it.
