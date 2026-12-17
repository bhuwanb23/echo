# Appendix — Source Notes & Provenance

## What this folder is
A structured summary of a multi-agent research conversation for a Codegeist 2026 hackathon build
(theme: *build with context, ship with confidence*; stack: Forge + Rovo + Teamwork Graph).
Four passes, in order:

1. **Empathize-stage sweep** — problem landscape, costs, prior winners → Opportunities A–E, ContextPilot hybrid.
2. **Technical sweep** — Teamwork Graph/Forge module inventory → "BlastRadius is saturated" warning, Drift (G).
3. **Pressure-test pass** — challenged unverified competitor claims; reframed Drift from dashboard → alerting ("Signal" v1 name).
4. **Ground-truth sweep** — 8+ blast-radius repos, curated-vs-Cypher constraint, Rovo agent limits → Signal notification triage (H), Tempo (I), Compass (J).
5. **Unification attempt + live-landscape check** — CLARITY (L): Signal+Tempo+Compass as one agent/brief/MCP over 6 shared curated queries; killed by reported occupants (Atlassian Telemetry ⭐, TriageMate/Pilot, Sprint Coach/Doctor, Sprint Sentinel) → gap analysis → CHRONICLE (M): cross-sprint recurring-pattern intelligence.
6. **Problem-Statement-first ideation** — PS defined before ideating (`../00-problem-statement/`): 7 symptoms → 1 root cause, "Jira is stateless / no team-memory layer" → **ECHO (N)**: Remember→Recognize→Respond, Forge Storage snapshots, 5 deterministic patterns. Signal (Pass-4 recommendation) superseded; its lens lives inside ECHO's Respond.
7. **Recall/Reach refinement** — user direction ("memory DB that analyzes chats; helps if problem recurs *and* if new") sharpened into RECALL (team history) + REACH (org-wide resolver index) over **structural signals only**; NLP-over-chat-text explicitly rejected (actions, not words). Spec: `../05-product/echo-mvp/04-recall-reach-memory-layer.md`.
8. **Worth-winning stress test → ECHO v2 (O)** — reported "memory" crowd (Precedent/Decisio decision-memory 7+, Once Bitten, ContextHeal, Sprint Autopsy) forced repositioning to *pattern detector* (Groundhog Day Detector / Org Resolver Network / Sprint Forecast); cross-sprint patterns + org resolver reported at 0. Form factor confirmed: **Agent** (Forge Rovo agent; Forge Storage internally).
9. **LOCKED end-to-end definition (§1–18)** → canonical spec split into `../05-product/echo-mvp/locked/01–06`. Refines drafts: Pattern-3 exact rule (N ∧ N−1 ∧ retro stored), RESPOND = sprint-boundary forecast, seeder "Horizon Squad" (Sprints 40–45, Dana/Ravi) as Day-1 deliverable, exact storage keys/schemas, 6 agent actions, MCP yaml, scheduler + fallback, scopes list, explicit non-goals, risk register, locked 6-day plan, 30s pitch. Innovation claim in §13 ("verified Dec 17, 2026") still requires Day-1 re-verification — see checklist.
10. **FULL SCOPE, ZERO CUTS (§1–24)** → supersedes Pass 9 entirely (`../05-product/echo-mvp/full-scope/`). Adds Patterns 6–8 (Carry-Over, Late Completion, Dependency Concentration), window 6→8, trends + health score, UI Kit Issue Panel/Project/Admin pages, Confluence ADF retro parsing, team config, 12 actions/5 MCP actions, patterns-history + issue-index + config storage, rich seeder (3 teams, Sprints 38–45, Dana/Ravi/Jamie), complete manifest/project structure, edge-case table, Marketplace listing, 60s pitch. User note: technical files may change during build. Internal inconsistencies to reconcile at build: severity thresholds (§6 Flow B ≥5/8 high vs §13 critical ≥6/8), scheduler interval (daily logic vs `interval: hour`), resolver-index key (now single `echo:org:resolver-index`).
11. **Tech stack spec** → `../02-platform/04-echo-tech-stack.md`: TS 5 strict+extras, pnpm, esbuild+Vite, @forge/react 10+/React 18, Zod 4 boundary validation, Vitest 4 (pure pattern engine, coverage gates), typed API/storage layers, typed errors + retry/backoff + structured logging, ESLint 9 (`no-explicit-any`=error)/Prettier, GitHub Actions (typecheck→lint→test→build→deploy), zero non-Forge/Zod runtime deps. Flagged ⚠️ for Day-1 verification: Vite-vs-Forge frontend build, `@forge/storage` vs `@forge/api` packaging, ESLint `.eslintrc.json` label vs flat config, @forge/react component exports, TS-runner for build/seed scripts, test table still says 5 patterns (now 8).

## Confidence levels (be honest in submission copy)
| Claim type | Confidence | Notes |
|---|---|---|
| Curated queries usable / Cypher EAP-gated; ≤25 rows; no implicit agent knowledge; one `rovo:mcp` | Medium-high | Reported consistently across passes w/ doc dates; re-confirm live (Checklist Day 1) |
| Blast-radius saturation (many teams) | High (directional) | 8+ GitHub repos reported in final pass; exact names unverified |
| Signal/Tempo/Compass white space | Medium → **superseded** | Pass-5 live search reported these lenses occupied (Telemetry et al.); verify names before citing |
| CLARITY neighbours (Telemetry/TriageMate/…) | Medium-low | Single agent-reported live search; Devpost/GitHub re-verification outstanding |
| ECHO/Chronicle white space | Medium | "No competitor found" in searched sources ≠ proof; search memory/chronicle/cross-sprint terms Day 1 |
| Cost/pain statistics | Medium | Secondary-reported; primary-verify before external use |
| Previous winners list | Medium | Sweep-reported; verify titles/years |
| Judging weights (20% × 5 criteria) | Medium | As cited in passes; confirm against official rules |

## Verification log (fill during Day 1)
| Date | Check | Result | Notes |
|---|---|---|---|
| _pending_ | Devpost gallery searches (blast/signal/…) | | |
| _pending_ | Curated-query live test (3+ queries) | | |
| _pending_ | Notification/activity fetch spike | | Signal go/no-go |
| _pending_ | Primary-source check of cost figures | | |

## Naming note
"Signal" named both the Drift-alerting reframe (Pass 3) and the notification-triage build (Pass 4);
it is now a Respond-lens inside ECHO. "Chronicle" (Pass 5) named the cross-sprint pattern capability;
**ECHO** (Pass 6) is the product built on it, named for the Problem Statement's root cause
(team memory). "Clarity" (Pass 5) is a rejected product name — retained only for the rejection record.
