# Decision Matrix — Opportunities vs. Judging Criteria

> Qualitative scores (● strong ◐ medium ○ weak) synthesised from the agent passes.
> "Competition" = crowding found in Codegeist 2026 landscape. Use to sanity-check, not as math.

| Idea | Innovation | Implementation (deterministic?) | Design (in-product?) | Impact (universality) | Presentation (<2 min?) | Competition | Verdict |
|---|---|---|---|---|---|---|---|
| A Knowledge Decay Radar | ◐ (obvious Confluence pain) | ○ (staleness inference fuzzy) | ◐ (score page risk) | ● ($500K–2M/yr rot) | ◐ | ◐ crowded-obvious | Superseded |
| B Context Bridge / ContextPilot | ◐ | ○ (many explicit actions; NL retrieval) | ● (in-issue panel) | ● ($50K/dev/yr) | ● ("7 tabs → 1") | ◐–○ | Superseded |
| C Onboarding Autopilot | ◐ (Frank-adjacent) | ○ (buddy depends on KB wiring) | ◐ | ● ($7.5–28K/hire) | ◐ | ◐ | Parked |
| D Jira for Humans | ◐ | ○ (NL→query + write actions) | ● | ● (non-eng abandonment) | ● | ○ (less crowded) | Parked |
| E Incident Memory | ◐ | ◐ (joins beyond minimal set) | ● (incident comment) | ◐ (SRE-focused) | ◐ (needs scenario) | ◐ (Runbook Rabbit precedent) | Parked |
| F Blast Radius | ○ (8+ repos) | ◐ (honest version needs EAP Cypher) | ● | ● | ● | 🔴 saturated | **Rejected** |
| G Drift (v1 dashboard) | ◐ (mature OKR category) | ● (pure traversal+arithmetic) | ○ (passive score) | ◐ (quarterly, leadership) | ◐ | ○ empty *in hackathon* | Evolved → alerting |
| G′ Drift (alerting v2) | ● | ● | ● | ◐ | ● | ○ | Principle kept; wedge changed |
| **H Signal** | **● (no competitor found)** | **● (curated joins + rubric)** | **● (brief comes to you)** | **● (every Jira user, hourly)** | **● (47→3 in 60s)** | **○ white space (verify)** | **★ Build** |
| I Tempo | ● | ● (stateful, slightly more) | ● (drift alert) | ◐ (sprint-cadenced) | ◐ (staged scenario) | ○ | Runner-up 1 |
| J Compass | ● | ● | ● (alert to both teams) | ◐ (multi-team orgs) | ◐ (needs blocked scenario) | ○ | Runner-up 2 |
| K Handoff | ◐ (1+ competitor) | ● | ● (issue comment) | ◐ (transfer moments only) | ● | ◐ | Parked |
| L CLARITY (unified H+I+J) | ○ (Telemetry + 5 reported) | ● (shared 6 queries) | ● (one brief) | ● | ● (Priya/Monday demo) | 🔴 occupied | **Rejected** |
| M CHRONICLE | ● (no competitor found*) | ● (multi-sprint time-series) | ● (pattern story) | ● | ● (surprising finding) | ○* | Absorbed → ECHO |
| **N ECHO (team memory)** | **●* (cross-sprint memory unoccupied*)** | **● (deterministic patterns + Forge Storage)** | **● (Remember→Recognize→Respond; alerts come to you)** | **● (all Scrum teams)** | **● (retro→recurrence arc, 4 min)** | **○*** | **★ Build** |

| **O ECHO v2 (pattern detector)** | **● (cross-sprint patterns + org resolver: 0 found*)** | **● (structural-only, 2 indexes)** | **● (Groundhog alert comes to you)** | **●** | **● (60s Groundhog moment)** | **○*** | **★ CURRENT** |
| N ECHO v1 ("team memory") | ◐ ("memory" grouped w/ Precedent/Decisio 7+) | ● | ● | ● | ● | ◐* | Mechanism kept; positioning → O |

> *Echo/Chronicle scores carry the same unverified-white-space caveat as Signal's: names/claims from the
> agent's live search must be re-checked on Devpost/GitHub (Day-1 checklist). CLARITY's row is the cautionary tale.

## Reading the matrix

- The finalists (H/I/J) win by *combination*: no ○ anywhere, curated-query feasible, brief/alert delivery.
- F fails only on Innovation/competition — a reminder that a great-sounding idea can still be a losing submission.
- Any future idea should be scored on this table **before** a line of code, including a fresh white-space search.
