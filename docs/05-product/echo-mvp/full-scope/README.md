# ECHO — Full Scope, Zero Cuts ★ CANONICAL (supersedes `../locked/`)

> **This replaces the previous time-constrained spec entirely.** No "cut if behind" — build the
> complete product. Technical specifics (manifest syntax, endpoint/scope strings) remain
> **changeable during build** — verify against live Forge docs; product scope below is locked.

## What changed vs. the previous (locked, cut-down) spec
| Previous | Now (full scope) |
|---|---|
| 5 patterns, cut to 3 if behind | **8 patterns, all built** |
| MCP cut if bugs | **MCP fully built — 5 actions** |
| Forecast cut if behind | **Fully built** |
| No UI | **Jira Issue Panel + Project Page + Admin Page (UI Kit, in-product — not a dashboard)** |
| Retro manual only | **Confluence retro structural parsing + manual entry** |
| No configuration | **Admin config: thresholds (4–12 window), team opt-in** |
| No trend | **Pattern trend ▲ worsening / ▼ improving / ─ stable / 🆕 new** |
| Minimal seeder | **Rich seeder: 3 teams, 8 sprints, all 8 patterns** |
| Scheduler + fallback | **Scheduled trigger fully built** (daily scanner; manual snapshot remains a backup action) |

Unchanged: Groundhog Day Problem (§1), structural-signals-only / zero-NLP method, RECALL/REACH/RESPOND verbs.

## Contents
| File | §§ | Build from it |
|---|---|---|
| [`01-patterns-and-signals.md`](01-patterns-and-signals.md) | §1–4 | Problem, verbs×surfaces, **8 pattern rules (window = 8)**, 20 signals |
| [`02-architecture-and-flows.md`](02-architecture-and-flows.md) | §5–6 | System diagram, Flows A–F (snapshot→detect→resolve→retro→panel→project page) |
| [`03-storage-schema.md`](03-storage-schema.md) | §7 | Complete schemas: snapshot, org resolver index, patterns+history, team config, issue index |
| [`04-api-agent-mcp.md`](04-api-agent-mcp.md) | §8–10 | Exhaustive APIs, **12 agent actions**, SKILL.md (verbatim intent), MCP (5 actions) |
| [`05-ui-confluence-health.md`](05-ui-confluence-health.md) | §11–13 | Issue Panel / Project Page / Admin Page, Confluence ADF retro parser, health-score algorithm |
| [`06-scheduler-seeder-manifest.md`](06-scheduler-seeder-manifest.md) | §14–18 | Daily scanner logic, full demo dataset+script, complete manifest shape, project structure, scopes justified |
| [`07-edge-risks-marketplace-pitch.md`](07-edge-risks-marketplace-pitch.md) | §19–24 | Edge cases, win case, bonus evidence, risk register, Marketplace listing, 60s pitch |

## Supersession map
- `../locked/` (cut-down locked spec) → **superseded**; keep for rationale.
- `../01–04` drafts, `../../06-execution/04-echo-build-plan.md` (6-day cuts) → superseded.
- Patterns **1–5 carry over with window 6→8** and refined rules (esp. P3); Patterns **6–8 are new**.
- Org resolver index key changes: per-team keys → single `echo:org:resolver-index` aggregate (see `03-…`).
