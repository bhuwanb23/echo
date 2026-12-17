# B — Context Bridge (→ "ContextPilot")

**Status:** Superseded — was the Pass-1 top pick (A+B hybrid), replaced after competitor/platform sweeps.

## Pitch
In-Jira Rovo panel: open an issue, instantly see related Confluence ADRs/decisions, recent
Bitbucket commits/PRs on the component, who else works related issues, past incidents/postmortems,
relevant Slack/Teams threads. Ask in natural language: *"What was decided about the auth migration in Q3?"*
Slogan demo: *"Before: 7 tabs. After: everything is right here."*

## Why it looked strong (Pass 1)
- Maps 1:1 to the theme ("Build with context") and Atlassian's own top-3 developer drag.
- Hits all bonus categories at once; addresses $50K/dev/yr switching + $500K–$2M/yr knowledge rot.

## Why it was dropped
1. **Platform reality:** a Forge Rovo agent has *no automatic knowledge access* — every surface
   (docs, PRs, threads, incidents) is an explicit action to build. Scope explodes past 6 days.
2. **Crowding:** "context dashboard/panel" is the second most obvious reading of the theme
   after blast radius; innovation differentiation is weak.
3. Natural-language Q&A over context reintroduces the flaky-retrieval risk later passes engineered out.

## Salvageable parts
- The in-issue panel as a *delivery surface* (Signal briefs/alerts can live there).
- Dependency/incident lookups as scoring inputs (see Signal rubric, Compass).
