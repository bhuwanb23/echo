# Opportunity Map — All Ideas Considered

> Every candidate from the four agent passes, kept for the record — including rejected ones,
> so nobody re-proposes a dead idea at 2 a.m. Scoring detail: [`../04-decision/02-decision-matrix.md`](../04-decision/02-decision-matrix.md).

| # | Idea | One-liner | Status |
|---|---|---|---|
| A | Knowledge Decay Radar | Detect stale Confluence pages from Jira/code changes; "Knowledge Health Score" | Superseded — crowded/obvious |
| B | Context Bridge → **ContextPilot** | In-issue panel surfacing related docs/PRs/people/incidents | Superseded (was Pass-1 top pick, as A+B hybrid) |
| C | Onboarding Autopilot | Personalised new-hire checklist + Rovo "team buddy" from org context | Parked — known space, Frank precedent nearby |
| D | Jira for Humans | Plain-English Jira for non-technical teams (no JQL/sprints) | Parked — strong pain, broader build |
| E | Incident Memory | JSM incident → past incidents/runbooks/deploys/experts + auto postmortem | Parked — Runbook Rabbit precedent; viable fallback |
| F | **Blast Radius / Ripple** | Pre-ship "what will this break?" risk score | ❌ **REJECTED — saturated (8+ repos)** |
| G | **Drift** | Goal→Epic→Issue→Activity health scoring; orphaned-effort detection | Evolved — reframed (dashboard weakness; mature OKR category) |
| H | **Signal** | Notification triage → "Daily Signal Brief" | Superseded — now a Respond-lens inside ECHO (N) |
| I | Tempo | Unexpected-work / sprint-drift detector (planons vs workons vs stuckons) | Superseded — lens inside ECHO |
| J | Compass | Cross-team dependency negotiation / aged-blocker heat map | Superseded — lens inside ECHO |
| K | Handoff | Auto context-brief when work crosses teams | Parked — 1+ competitor reported; needs sharper trigger |
| L | **CLARITY** | Unified Signal+Tempo+Compass, one agent/"three lenses" | ❌ **REJECTED — occupied** (TriageMate/Pilot, Sprint Coach/Doctor/Sentinel, Atlassian Telemetry) |
| M | **CHRONICLE** | Cross-sprint pattern intelligence (why / who / corrective action) | Pivot — absorbed into ECHO |
| N | **ECHO** | Persistent team memory: Remember→Recognize→Respond across sprints | ★ **RECOMMENDED BUILD** (from PS in `../00-problem-statement/`) |
| O | **ECHO v2** | Same engine, repositioned: **pattern detector** (Groundhog Day + Org Resolver Network + Forecast); RECALL/REACH over Team+Org memory | ★ **CURRENT — pitch/demo lead; don't say "memory"** |

## Shared design DNA (why H/I/J survived the cuts — now carried into ECHO)

> H/I/J note: as *standalone* entries they were overtaken when CLARITY (L) was found
> occupied; their lenses live on inside ECHO's Respond step (N), now driven by cross-sprint memory.

1. **Deterministic engine** — graph lookups + arithmetic. No flaky NLP/classification step that can fail live in judging.
2. **Curated queries only** — no EAP/Cypher dependency (see `../02-platform/02-teamwork-graph-api.md`).
3. **Comes to you** — brief/alert/chat answer, not a dashboard (winner rule #2).
4. **All 4 bonus prizes** — `rovo:agent` + `rovo:skill` + `rovo:mcp` + Teamwork Graph, honestly earned.
5. **≤2-minute demo** — a before/after so clear a judge gets it instantly.

## Category guidance

- **Apps for Software Teams:** ECHO (default framing), Incident Memory. (Signal/Tempo now lenses inside ECHO.)
- **Apps for Business Teams:** Drift, Jira-for-Humans, Onboarding — historically less competitive;
  Signal can be reframed here too (noise is *worse* for non-technical users).
- **Specialized Industries:** blast-radius crowd targets this; avoid unless differentiating hard.
