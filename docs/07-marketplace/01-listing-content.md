# ECHO — Marketplace Listing Content (§10.1)

Ready-to-paste listing copy for the Atlassian Marketplace submission. Assets referenced
below live in [`assets/`](assets/) (mockups generated from demo data for this phase —
replace with real captures after the staging deploy; see §"Screenshot replacement").

## App identity

| Field | Value |
|---|---|
| App name | ECHO |
| Tagline | Cross-sprint pattern detection for Scrum teams |
| Support URL | https://github.com/bhuwanb23/echo/issues |
| Documentation URL | https://github.com/bhuwanb23/echo/blob/main/README.md |
| Logo | `assets/logo-512.png` (512×512 PNG) |

## Short description (132 / 160 chars)

> ECHO detects recurring sprint failures across sprints — same blockers, same injectors, same bottlenecks — and routes you to the fix.

## Long description

### The problem

Your team doesn't fail randomly. The same external team blocks the same kind of work sprint after sprint. The same person injects scope under the same deadline pressure. The same three issues carry over, again and again — everyone feels it, nobody can prove it, so retros produce intentions instead of fixes.

Sprint reviews look at one sprint at a time. ECHO looks across all of them.

### How ECHO works

ECHO takes a structural snapshot at every sprint close — planned vs completed vs carried-over issues, who injected what and when, who blocked what from outside the team, how work actually timed out across the sprint — and stores it as evidence. From that history it deterministically detects eight recurring failure patterns, scores team health (0–100), forecasts next-sprint completion, and indexes who has actually resolved similar blockers before. Structural signals only: no prose parsing, no sentiment, no NLP guesses — every claim ECHO makes is backed by sprint evidence you can inspect.

### The 8 patterns ECHO detects

1. **🔁 Recurring Blocker** — the same external team blocks your sprint repeatedly, sprint after sprint.
2. **💉 Scope Injection** — chronic mid-sprint additions, and who keeps injecting them.
3. **📋 Retro Missed** — a corrective action committed in a retro, followed by the same pattern firing again.
4. **📉 Velocity Decay** — your completion rate is in structural decline across recent sprints.
5. **⚠️ Bottleneck** — one person is the resolver for nearly every externally-blocked issue: a bus-factor risk with evidence.
6. **📦 Carry-Over** — the same issues planned, carried, and re-planned across a cascade of sprints.
7. **🌙 Late Completion** — work clusters into the final stretch of the sprint instead of landing steadily.
8. **🕸️ Dependency Concentration** — your blockers depend on an ever-narrower set of external teams.

### Three verbs: RECALL, REACH, RESPOND

- **RECALL** — "Have we seen this before?" ECHO answers with the pattern, its history across sprints, and who resolved it last time.
- **REACH** — "Who can unblock this?" ECHO searches the org-wide resolver index — people who previously resolved similar blockers, matched on labels, components, and recency — and gives you the escalation chain, including their manager.
- **RESPOND** — at sprint close, ECHO forecasts completion, summarises active risks, and tells you exactly what to do in planning.

Talk to ECHO in Rovo ("Why does Horizon keep missing sprint goals?"), or work where you already are: badges on Jira issues that are part of a recurring pattern, a project page showing health, patterns, velocity, forecast and retro follow-through, and an hourly scanner that snapshots every sprint close automatically. Link a Confluence retro page and ECHO imports its action table to track whether commitments actually held.

### Compatibility

Jira Software Cloud and Confluence Cloud (retro-page integration). ECHO requires the scrum board/sprint model — see the compatibility declaration. Built entirely on the Atlassian Forge platform: your data stays in Atlassian-hosted Forge Storage, and ECHO makes no calls outside Atlassian APIs.

## Screenshots

| # | File | Caption (Marketplace) |
|---|---|---|
| 1 | `assets/screenshots/01-issue-panel-badge.png` | Recurring-pattern badges directly on the Jira issue — "Carry-Over: seen in 5 of last 8 sprints". |
| 2 | `assets/screenshots/02-project-page-patterns.png` | The ECHO project page: health score, detected patterns with severity and evidence, velocity and forecast. |
| 3 | `assets/screenshots/03-rovo-conversation.png` | Ask ECHO in Rovo — RECALL with evidence and an action path, every time. |

## Screenshot replacement (post-deploy)

Current PNGs are mockups rendered from the Phase 7 demo dataset (Horizon/Auth/Falcon teams)
using the app's real styles and copy, generated before a live deploy was possible
(Node/app.id prereqs — see [Phase 9](../06-execution/05-phase0-scaffold-status.md)).
After the staging deploy + demo seed, re-capture the same three surfaces on a real site
at the same names/captions: (1) a seeded carried-over issue (PROJ-142) issue panel,
(2) the Horizon project page patterns table, (3) a Rovo conversation asking why Horizon
keeps missing sprint goals. Mockup HTML sources are kept in `assets/mockups-src/` for reference.
