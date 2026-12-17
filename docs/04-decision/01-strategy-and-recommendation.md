# Strategy & Recommendation — Build Signal → ECHO

> **Current recommendation (Passes 5–6): ECHO (Opportunity N).** The Signal case below is retained
> as the historical Pass-4 rationale and as ECHO's Respond-lens justification. What changed:
> (1) CLARITY unified Signal+Tempo+Compass — then a live landscape check found that exact concept
> already occupied (Atlassian Telemetry et al., Opportunity L); (2) the team then defined the
> Problem Statement first (`../00-problem-statement/01-problem-statement.md`): 7 symptoms, 1 root
> cause — *Jira has no team-memory layer*. ECHO = Chronicle's cross-sprint pattern engine framed
> as that missing memory (Remember→Recognize→Respond), with all Signal/Tempo/Compass lenses as
> Respond expressions. If in doubt, follow ECHO docs; use this file for the older rubric-by-rubric case.

## The recommendation (final pass)

**Build "Signal" — a Rovo agent that triages Jira notification noise into a Daily Signal Brief,**
scored deterministically from Teamwork Graph relationships (you → team → projects → issues → links),
exposed via chat and `rovo:mcp`. Runners-up if blocked: Tempo (I), then Compass (J).

## Case by judging criterion (20% each — weights as cited in the sweep)

| Criterion | Signal's case |
|---|---|
| **Innovation** | Zero blast-radius/stale-docs overlap; the *notification layer* is unoccupied territory in this competition. Simple to explain, non-obvious in context. (Caveat: verify Devpost — see risks.) |
| **Technological implementation** | Deterministic scoring = no model step to fail on novel input during judging. Curated queries (Preview, available now — no EAP wait). Every score explainable. One `rovo:mcp`, one `rovo:skill`, explicit actions. |
| **Design** | One surface: the Brief. It comes to you (page/panel/chat) — the exact pattern of every past winner. No new dashboard to learn or abandon. |
| **Potential impact** | Every Jira user suffers notification noise daily; 10M+ monthly users feel it. Worse for non-technical teams (Business Teams reframe available). Judges have personally lived the pain this morning. |
| **Presentation** | 60–90s unambiguous loop. "47 notifications. Signal says 3 matter. Here's why each one matters. The rest is noise." Then: same question in chat. Then: same question from Cursor via MCP. |

**Bonus prizes:** one submission, eligible for Grand Prize + all four bonus categories
(Best Agents, Best Atlassian MCP, Best Teamwork Graph, Best Marketplace published).

## Why the obvious picks lost (strategy in one paragraph)

Blast radius is saturated (Innovation death). Stale-docs/context-panels are the second-most-obvious
landscape and lean on fuzzy retrieval the platform doesn't give you for free. Goal-tracking (Drift v1)
is a mature external SaaS category and a passive artefact. Signal keeps the one structural advantage
all finalists share — *deterministic graph joins over curated queries, delivered as a brief* — and
points it at the most frequent, most universal, least contested pain available.

## Strategic principles distilled (apply to any pivot)

1. Deterministic over clever: if a step can fail on a judge's test org, cut it or make it arithmetic.
2. Curated-query realism: sequential typed lookups + your joins; never assume Cypher access.
3. Intervene, don't report: alerts/briefs > dashboards/scores.
4. Check white space before building: Devpost + GitHub search, logged with dates.
5. Avoid the shared AI-template look (crypto seals, policy engines, identical scaffolding).
6. Narrow wedge, specific persona, 2-minute demo — winner rules, every time.
