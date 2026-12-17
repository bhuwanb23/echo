# Codegeist 2026 — Research & Strategy Docs

> **Purpose:** Consolidated, summarized record of the multi-agent research conversation
> (Empathize-stage sweep → technical/platform sweep → competitor sweep → final recommendation).
> This folder replaces the raw chat transcript with a navigable knowledge base for the build.
>
> **Theme (as researched):** *Build with context, ship with confidence* — Forge + Rovo + Teamwork Graph.

---

## TL;DR — Where the conversation landed

1. **Don't build "Blast Radius."** It is the most saturated idea in Codegeist 2026
   (8+ public GitHub repos found, plus a shipping Marketplace app). Innovation score would be near zero.
2. **Don't rely on full Cypher / persisted Teamwork Graph queries.** They are EAP-gated.
   **Curated queries are in Preview and usable now** (max 25 rows/page, curated root fields only).
   Design around the curated set. → [`02-platform/02-teamwork-graph-api.md`](02-platform/02-teamwork-graph-api.md)
3. **A Forge Rovo agent does not "just know" Jira/Confluence.** Every datum must be fetched via explicit actions. → [`02-platform/03-rovo-agents-and-mcp.md`](02-platform/03-rovo-agents-and-mcp.md)
4. **Recommended build (final agent pass): "Signal" — Intelligent Notification Triage Agent.**
   Deterministic scoring of Jira notification noise using Teamwork Graph user→team→work relationships;
   outputs a *"Daily Signal Brief"* (3 items that matter out of 47). Zero direct competitors found,
   universal pain, finishable in ~6 days, eligible for all 4 bonus prizes.
   → [`03-opportunities/H-signal-notification-triage.md`](03-opportunities/H-signal-notification-triage.md)
5. **Runners-up:** `Tempo` (unexpected-work / sprint-drift detector) and `Compass`
   (cross-team dependency negotiation). Both use the same deterministic-graph engine.

### How the recommendation evolved (don't re-litigate blindly)

| Pass | Top pick at the time | What changed it |
|---|---|---|
| 1. Problem sweep | **ContextPilot** (Knowledge Decay Radar + Context Bridge hybrid) | Competitor sweep showed both halves are crowded/obvious |
| 2. Technical sweep | **Drift** (Goal-to-Work Alignment Radar) | — |
| 3. Pressure-test | **Signal (reframed Drift)** — alert-and-route, not a health dashboard | OKR/goal-tracking is a mature SaaS category outside Atlassian; passive dashboards don't win |
| 4. Ground-truth sweep | **Signal = Notification Triage** (same name, sharper wedge), Tempo & Compass as alternates | Verified blast-radius saturation (8+ repos), curated-query constraint, real user complaints about notification noise |

> ⚠️ Some competitor/claim details from earlier passes were **secondhand and unverified**
> (e.g. exact repo names, Devpost gallery contents). Treat them as leads to verify, not facts.
> See [`04-decision/03-risks-and-open-questions.md`](04-decision/03-risks-and-open-questions.md)
> and [`06-execution/03-verification-checklist.md`](06-execution/03-verification-checklist.md).

---

## Folder map

```
docs/
├── README.md                                  ← you are here (index + TL;DR)
├── 01-research/                               ← Empathize stage: pain, cost, prior winners
│   ├── 01-problem-landscape.md                ← 5 mega-problems with costed evidence
│   ├── 02-previous-winners.md                 ← Codegeist winners 2022–2025 + winning pattern
│   └── 03-competitor-landscape.md             ← Blast-radius saturation, template pattern
├── 02-platform/                               ← What Forge / Teamwork Graph / Rovo actually allow
│   ├── 01-forge-modules.md                    ← rovo:agent / rovo:skill / rovo:mcp / action
│   ├── 02-teamwork-graph-api.md               ← Curated queries (Preview) vs Cypher (EAP), query table
│   └── 03-rovo-agents-and-mcp.md              ← Agent limits, explicit-actions rule, MCP exposure
├── 03-opportunities/                          ← Every idea considered (A–K), incl. rejected ones
│   ├── README.md                              ← Opportunity map + comparison at a glance
│   ├── A-knowledge-decay-radar.md
│   ├── B-context-bridge-contextpilot.md
│   ├── C-onboarding-autopilot.md
│   ├── D-jira-for-humans.md
│   ├── E-incident-memory.md
│   ├── F-blast-radius-REJECTED.md             ← Why *not* to build the obvious idea
│   ├── G-drift-goal-alignment.md
│   ├── H-signal-notification-triage.md        ← ★ RECOMMENDED
│   ├── I-tempo-unexpected-work.md             ← Runner-up 1
│   ├── J-compass-cross-team-dependency.md     ← Runner-up 2
│   └── K-handoff-context-transfer.md
├── 04-decision/                               ← Scoring, evolution, risks
│   ├── 01-strategy-and-recommendation.md      ← Rubric-by-rubric case for Signal
│   ├── 02-decision-matrix.md                  ← All opportunities vs. the 5 judging criteria
│   └── 03-risks-and-open-questions.md         ← Blockers, unverified claims, honest pushback
├── 05-product/
│   ├── 01-personas.md
│   ├── 02-mvp-scope.md                        ← What to cut ruthlessly
│   └── signal-mvp/
│       ├── 01-scoring-algorithm.md            ← Deterministic triage rubric (draft)
│       ├── 02-architecture-and-manifest.md    ← Modules, scopes, query chain (to fill in build)
│       └── 03-demo-script.md                  ← 90-second loop + 5-minute video beats
└── 06-execution/
    ├── 01-6-day-build-plan.md
    ├── 02-workstreams-and-cut-list.md
    └── 03-verification-checklist.md           ← Do-these-today checks (EAP, Devpost, free-site test)
└── appendix/
    └── source-notes.md                        ← Provenance, confidence levels, what to re-verify
```

## How to use these docs

- **Picking the final idea?** Read `04-decision/` then `03-opportunities/README.md`.
- **Starting to code?** Read `02-platform/` first (hard constraints), then `05-product/signal-mvp/`.
- **Planning the week?** `06-execution/`.
- **Challenging the conclusion?** `04-decision/03-risks-and-open-questions.md` — start there.
