# ECHO — Locked Specification (cut-down version, SUPERSEDED)

> ⚠️ **Superseded by [`../full-scope/`](../full-scope/README.md) — "Full Scope, Zero Cuts."**
> Build from full-scope (8 patterns, UI panels, admin config, trend, rich seeder). This folder's
> §17 cut-plan and 5-pattern rules no longer apply; kept for rationale/history.

> **This folder is the source of truth.** It condenses the locked end-to-end definition
> (18 sections) into buildable parts. Where earlier Echo drafts (`../01-` … `../04-…`,
> Opportunities N/O) conflict with this folder, **this folder wins** — drafts are kept for rationale.
>
> **Form factor: Agent.** A Forge Rovo agent app, not a website/standalone DB.
> Forge Storage is the internal memory layer under the agent.

## Locked definition in 30 seconds
- **Problem:** The Groundhog Day Problem — Scrum teams repeat the same sprint failures for months;
  Jira has zero cross-sprint memory; nobody connects the dots. (PS detail: `../../../00-problem-statement/`)
- **Product:** A Rovo agent that detects recurring failure patterns across sprints and routes you
  to the fix before the cycle repeats.
- **Verbs:** RECALL (history + last resolver) · REACH (org resolver for novel problems) ·
  RESPOND (proactive sprint-boundary alert + forecast).
- **Method:** Structural signals only (links, dates, assignees, teams) — **no NLP, no dashboards.**

## Contents
| File | Locked sections | Use it to build |
|---|---|---|
| [`01-problem-and-patterns.md`](01-problem-and-patterns.md) | §1–4 Problem, personas, signals, 5 patterns | Pattern engine rules |
| [`02-architecture-and-dataflow.md`](02-architecture-and-dataflow.md) | §5 Architecture + Steps A–D | App wiring, snapshot→detect→agent→MCP flow |
| [`03-storage-schema.md`](03-storage-schema.md) | §6 Storage schema (3 key families) | Forge Storage implementation |
| [`04-api-actions-mcp.md`](04-api-actions-mcp.md) | §7 APIs · §8 Agent actions+SKILL · §9 MCP | Every call/action/tool to implement |
| [`05-trigger-seeder-scopes.md`](05-trigger-seeder-scopes.md) | §10 Scheduler · §11 Demo seeder · §12 Scopes | Scheduled trigger, judges' demo data, manifest scopes |
| [`06-judging-scope-risks-plan-pitch.md`](06-judging-scope-risks-plan-pitch.md) | §13–18 Judging, bonuses, non-goals, risks, 6-day plan, 30s pitch | Submission copy + execution |

## Key refinements vs. earlier drafts (don't build the drafts)
1. **Pattern 3 rule tightened:** pattern in Sprint N **and** N−1 **and** retro action stored for it
   (drafts said looser recurrence) → `01-…§4`.
2. **RESPOND redefined:** proactive alert *at sprint boundary* with forecast (drafts: generic alert-on-match).
3. **Demo seeder is Day-1 priority**, not a Day-6 afterthought: `seedDemoData` builds "Horizon Squad"
   (6 snapshots, Sprints 40–45) so judges see all 5 patterns in ~60s → `05-…§11`.
4. **Exact storage keys/schemas locked** (`echo:team:{teamId}:sprint:{sprintId}`,
   `echo:org:resolver:{resolverTeamId}`, `echo:team:{teamId}:patterns:latest`) → `03-…`.
5. **Scope cuts locked:** no UI panels/dashboards, no Confluence parsing (retro via `addRetroAction`),
   no charts, no Slack/Teams, no webhooks, no Cypher → `06-…§15`.
