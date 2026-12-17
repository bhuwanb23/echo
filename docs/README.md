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
4. **⚠️ SUPERSEDED (Passes 5–6): Recommended build is now "ECHO" — persistent team memory
   across sprints (Remember → Recognize → Respond),** derived from a formally defined Problem
   Statement (`00-problem-statement/`). Signal/Tempo/Compass survive as expressions of ECHO's
   Respond step, not as the product.
   **v2 sharpening:** pitch it as a *pattern detector* (Groundhog Day Detector + Org Resolver
   Network + Sprint Forecast), never "memory" — that word is crowded (Precedent/Decisio…).
   Read paths: **RECALL** (your history) + **REACH** (who in the org solved it), structural signals only.
   → [`03-opportunities/O-echo-v2-pattern-detector.md`](03-opportunities/O-echo-v2-pattern-detector.md),
   [`03-opportunities/N-echo-team-memory.md`](03-opportunities/N-echo-team-memory.md).
   **Form factor in one word: Agent.**
5. **CLARITY (unified Signal+Tempo+Compass) was proposed — then killed by the live landscape:**
   TriageMate, TriagePilot, Sprint Coach, Sprint Doctor, Sprint Sentinel, and especially
   *Atlassian Telemetry* already occupy "one app, three lenses." → Chronicle (cross-sprint
   patterns) was the pivot; ECHO is its product form.
   → [`03-opportunities/L-clarity-unified-REJECTED.md`](03-opportunities/L-clarity-unified-REJECTED.md),
   [`03-opportunities/M-chronicle-sprint-patterns.md`](03-opportunities/M-chronicle-sprint-patterns.md)

### How the recommendation evolved (don't re-litigate blindly)

| Pass | Top pick at the time | What changed it |
|---|---|---|
| 1. Problem sweep | **ContextPilot** (Knowledge Decay Radar + Context Bridge hybrid) | Competitor sweep showed both halves are crowded/obvious |
| 2. Technical sweep | **Drift** (Goal-to-Work Alignment Radar) | — |
| 3. Pressure-test | **Signal (reframed Drift)** — alert-and-route, not a health dashboard | OKR/goal-tracking is a mature SaaS category outside Atlassian; passive dashboards don't win |
| 4. Ground-truth sweep | **Signal = Notification Triage** (same name, sharper wedge), Tempo & Compass as alternates | Verified blast-radius saturation (8+ repos), curated-query constraint, real user complaints about notification noise |
| 5. Unification attempt | **CLARITY** — Signal+Tempo+Compass, one agent/brief/MCP ("three lenses") | Live search found 5–6 occupants incl. Atlassian Telemetry → CLARITY rejected on Innovation |
| 6. Problem-Statement-first | **CHRONICLE → ECHO** — cross-sprint team memory, Remember→Recognize→Respond | PS defined first: 7 symptoms, 1 root cause ("Jira is stateless — no team memory layer"). Competitors are all single-sprint; none do recurrence/root-cause/corrective action |
| 7. Recall/Reach refinement | **ECHO + Org Memory** — RECALL (recurring, your team) + REACH (new to you, solved elsewhere in org), structural signals only | User push: "analyze chats → help if problem recurs **and** if new." NLP-over-text explicitly rejected; actions-not-words. Two Forge Storage indexes, one engine |
| 8. Worth-winning stress test | **ECHO v2 (O)** — repositioned as **pattern detector**: Groundhog Day Detector + Org Resolver Network + Sprint Forecast | "Memory" found crowded (Precedent/Decisio 7+, Once Bitten, ContextHeal, Sprint Autopsy) — but cross-sprint patterns/org resolver = 0 found. Rule: never pitch "memory" |
| 9. **LOCKED spec** | **ECHO locked end-to-end definition (§1–18)** — canonical build blueprint in `05-product/echo-mvp/locked/` | Supersedes draft details: Pattern-3 rule tightened, RESPOND = sprint-boundary forecast, seeder = Day-1 priority, exact storage keys/scopes/actions/MCP/scheduler locked |
| 10. **FULL SCOPE (current)** | **ECHO — Full Scope, Zero Cuts (§1–24)** in `05-product/echo-mvp/full-scope/` | Replaces all "cut if behind" logic: 8 patterns (window 8), trends, health score, Issue Panel + Project Page + Admin, Confluence retro parsing, config, 12 actions/5 MCP, rich 3-team/8-sprint seeder. Technical files (manifest/APIs) explicitly changeable during build |
| 11. **Tech stack locked** | **TS5 strict · Forge · @forge/react10+React18 · esbuild+Vite · Zod4 · Vitest4 · pnpm · ESLint9/Prettier · typed Storage/API layers · GitHub Actions** → `02-platform/04-echo-tech-stack.md` | Zero non-Forge/Zod runtime deps; pure-function pattern engine; versions flagged ⚠️ for Day-1 verification (Forge React build pipeline, `@forge/storage` packaging, ESLint flat config, component exports, 5→8 pattern tests) |

> ⚠️ Some competitor/claim details from earlier passes were **secondhand and unverified**
> (e.g. exact repo names, Devpost gallery contents). Treat them as leads to verify, not facts.
> See [`04-decision/03-risks-and-open-questions.md`](04-decision/03-risks-and-open-questions.md)
> and [`06-execution/03-verification-checklist.md`](06-execution/03-verification-checklist.md).

---

## Folder map

```
docs/
├── README.md                                  ← you are here (index + TL;DR)
├── 00-problem-statement/
│   └── 01-problem-statement.md                ← ★ PS first: 7 symptoms → 1 root cause (Jira has no team memory)
├── 01-research/                               ← Empathize stage: pain, cost, prior winners
│   ├── 01-problem-landscape.md                ← 5 mega-problems with costed evidence
│   ├── 02-previous-winners.md                 ← Codegeist winners 2022–2025 + winning pattern
│   └── 03-competitor-landscape.md             ← Blast-radius saturation, template pattern
├── 02-platform/                               ← What Forge / Teamwork Graph / Rovo actually allow
│   ├── 01-forge-modules.md                    ← rovo:agent / rovo:skill / rovo:mcp / action
│   ├── 02-teamwork-graph-api.md               ← Curated queries (Preview) vs Cypher (EAP), query table
│   ├── 03-rovo-agents-and-mcp.md              ← Agent limits, explicit-actions rule, MCP exposure
│   └── 04-echo-tech-stack.md                  ← ★ TS/Vite/Zod/Vitest/pnpm stack, deps, CI gates (⚠️ verify)
├── 03-opportunities/                          ← Every idea considered (A–N), incl. rejected ones
│   ├── README.md                              ← Opportunity map + comparison at a glance
│   ├── A-knowledge-decay-radar.md
│   ├── B-context-bridge-contextpilot.md
│   ├── C-onboarding-autopilot.md
│   ├── D-jira-for-humans.md
│   ├── E-incident-memory.md
│   ├── F-blast-radius-REJECTED.md             ← Why *not* to build the obvious idea
│   ├── G-drift-goal-alignment.md
│   ├── H-signal-notification-triage.md        ← Superseded (now a lens inside ECHO)
│   ├── I-tempo-unexpected-work.md             ← Superseded (lens inside ECHO)
│   ├── J-compass-cross-team-dependency.md     ← Superseded (lens inside ECHO)
│   ├── K-handoff-context-transfer.md
│   ├── L-clarity-unified-REJECTED.md          ❌ CLARITY — occupied by Telemetry et al.
│   ├── M-chronicle-sprint-patterns.md         ← Pivot bridge CLARITY→ECHO
│   ├── N-echo-team-memory.md                  ← ECHO v1 mechanism (still valid)
│   └── O-echo-v2-pattern-detector.md          ← ★ CURRENT positioning (Groundhog Day/Resolver/Forecast)
├── 04-decision/                               ← Scoring, evolution, risks
│   ├── 01-strategy-and-recommendation.md      ← Case for Signal, + ECHO addendum (current)
│   ├── 02-decision-matrix.md                  ← All opportunities vs. the 5 judging criteria
│   └── 03-risks-and-open-questions.md         ← Blockers, unverified claims, honest pushback
├── 05-product/
│   ├── 01-personas.md
│   ├── 02-mvp-scope.md                        ← Signal scope (superseded by ECHO scope below)
│   ├── signal-mvp/                            ← Archived Signal specs (lens reference)
│   │   ├── 01-scoring-algorithm.md            ← Deterministic triage rubric (draft)
│   │   ├── 02-architecture-and-manifest.md    ← Modules, scopes, query chain
│   │   └── 03-demo-script.md                  ← 90-second loop + 5-minute video beats
│   └── echo-mvp/                              ← Product specs (drafts 01–04 superseded-in-detail)
│       ├── full-scope/                        ← ★★★ CANONICAL now: Full Scope Zero Cuts (§1–24)
│       │   ├── README.md                      ← Change table vs cut-down spec + contents
│       │   ├── 01-patterns-and-signals.md     ← §1–4: 8 patterns (window 8), trends, 20 signals
│       │   ├── 02-architecture-and-flows.md   ← §5–6: system + Flows A–F
│       │   ├── 03-storage-schema.md           ← §7: snapshot/config/issue-index/resolver-index
│       │   ├── 04-api-agent-mcp.md            ← §8–10: APIs, 12 actions, SKILL.md, MCP×5
│       │   ├── 05-ui-confluence-health.md     ← §11–13: Issue Panel/Project/Admin, ADF parser, health
│       │   ├── 06-scheduler-seeder-manifest.md← §14–18: scanner, seeder+demo, manifest, structure, scopes
│       │   └── 07-edge-risks-marketplace-pitch.md ← §19–24: edge cases, risks, listing, 60s pitch
│       ├── locked/                            ← Superseded cut-down spec (§1–18, 5 patterns) — history
│       │   ├── README.md                      ← Locked index + refinements vs drafts
│       │   ├── 01-problem-and-patterns.md     ← §1–4 Groundhog Day, signals, 5 exact pattern rules
│       │   ├── 02-architecture-and-dataflow.md← §5 Scheduler→Snapshot→Storage→Engine→Agent/MCP/Seeder
│       │   ├── 03-storage-schema.md           ← §6 Exact keys/schemas (team/org/patterns)
│       │   ├── 04-api-actions-mcp.md          ← §7–9 APIs, 6 agent actions, SKILL rules, MCP yaml
│       │   ├── 05-trigger-seeder-scopes.md    ← §10–12 Scheduler, Horizon Squad seeder, scopes
│       │   └── 06-judging-scope-risks-plan-pitch.md ← §13–18 Rubric, cuts, risks, plan, 30s pitch
│       ├── 01-snapshot-schema.md              ← Draft (rationale/provenance)
│       ├── 02-pattern-engine.md               ← Draft (alert templates)
│       ├── 03-demo-script.md                  ← Draft (Groundhog narrative spine)
│       └── 04-recall-reach-memory-layer.md    ← Draft (no-NLP guardrail still applies)
└── 06-execution/
    ├── 01-6-day-build-plan.md                 ← Signal plan (archived)
    ├── 02-workstreams-and-cut-list.md
    ├── 03-verification-checklist.md           ← Do-these-today checks (EAP, Devpost, free-site test)
    └── 04-echo-build-plan.md                  ← ★ Current 6-day ECHO plan
└── appendix/
    └── source-notes.md                        ← Provenance, confidence levels, what to re-verify
```

## How to use these docs

- **Why are we building this at all?** Read `00-problem-statement/` first — the PS gates every idea.
- **Picking the final idea?** Read `04-decision/` then `03-opportunities/README.md` (current pick: N/ECHO).
- **Starting to code?** Read `02-platform/` first (hard constraints), then **`05-product/echo-mvp/full-scope/`** (canonical; technical strings verified/adjusted during build).
- **Planning the week?** `06-execution/04-echo-build-plan.md`.
- **Challenging the conclusion?** `04-decision/03-risks-and-open-questions.md` — start there.
