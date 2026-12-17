# N — ECHO: Team Memory for Jira

> **v2 note (Passes 7–8):** Mechanism below stands; *positioning* moved to
> [`O-echo-v2-pattern-detector.md`](O-echo-v2-pattern-detector.md) — lead with **"pattern detector,"
> not "memory"** (memory-word crowded: Precedent/Decisio et al.), and read via **RECALL + REACH**
> over Team+Org memory indexes ([`../05-product/echo-mvp/04-recall-reach-memory-layer.md`](../05-product/echo-mvp/04-recall-reach-memory-layer.md)).
> Form factor in one word: **Agent.**

**Status:** Current recommendation, v2-sharpened in O (supersedes Signal H as standalone; Signal/Tempo/Compass
survive as expressions of ECHO's Respond step). Derived strictly from the Problem Statement
([`../00-problem-statement/01-problem-statement.md`](../00-problem-statement/01-problem-statement.md)).

## One-sentence pitch
> **ECHO gives your team the one thing Jira never had — memory — so the same sprint failures never repeat.**
> Tagline: *"Your team's memory — so the same failures never repeat."*

## What it is
A Rovo agent that builds **persistent team memory across sprints** — detecting recurring patterns,
surfacing them proactively when they reappear, and giving the specific action to break the cycle.

## The mechanism — three verbs, the entire product

| Verb | When | What it does |
|---|---|---|
| **REMEMBER** | Sprint close (triggered/scheduled) | Snapshot what happened — scope changes/injections (who+which team), blockers (cross-team? days? resolved by whom), planned vs actual velocity, retro action items — into **Forge Storage** |
| **RECOGNIZE** | During sprint | Compare current events against stored snapshots; deterministic pattern matches (engine: [`../05-product/echo-mvp/02-pattern-engine.md`](../05-product/echo-mvp/02-pattern-engine.md)) |
| **RESPOND** | On match, or when asked | Alert/brief with history + named people/teams + corrective action + escalation path |

Delivered via: chat (*"What patterns should I watch this sprint?"*) · Sprint Memory Brief
(Confluence, auto-posted) · MCP from Cursor/Claude Desktop.

## How ECHO solves the Problem Statement (P1–P7)

| Problem | ECHO's answer |
|---|---|
| P1 Notification noise | Scores alerts against memory: recurring-blocker alerts matter; routine noise that never mattered is collapsed |
| P2 Context switching | Brief pre-filters by what mattered in *past* sprints — no rebuilding context |
| P3 Unplanned work | Flags injection *as it happens*: "4th sprint running with mid-sprint adds from Team Nova" |
| P4 Cross-team blocks | Tracks recurring team-pair blocking: "Auth Squad blocked you in 5 of last 6 sprints (auth work)" |
| P5 Knowledge in heads | Memory knows *who resolved what*: "Last time, Raj (Auth) fixed it in Sprint 42 — talk to Raj" |
| P6 Retro insights forgotten | Captures retro commitments, checks follow-through: "'Sync with Auth Squad' committed Sprint 44 — pattern recurred in 45/46/47" |
| P7 No cross-sprint patterns | **This is the core product** |

## Why Teamwork Graph is load-bearing (not decorative)
Without it ECHO could only say *"AUTH-204 blocked SHOP-102."* With it:
*"Auth Squad blocked Checkout Squad in 4 of 6 sprints; resolver is always Raj; Raj's manager is
Priya — escalate to Priya."* Injection/blocker **team attribution, resolver identity, and manager
escalation** all come from the six curated queries (`atlassianUserAssignedJiraWorkItems`,
`teamworkGraph_teamUsers`, `teamworkGraph_userTeams`, `teamworkGraph_userManager`,
`teamworkGraph_teamActiveProjects`, `jiraWorkItemComments`) — see
[`../02-platform/02-teamwork-graph-api.md`](../02-platform/02-teamwork-graph-api.md).

## User experiences (the three demo scenes)
1. **Sprint Start Brief** — *"What should I watch out for this sprint?"* → recurring patterns with
   counts, usual resolver, stale retro action, suggested action; plus one positive trend (7→… days).
   Footer: *"Memory confidence: based on 6 stored sprint snapshots."*
2. **Mid-Sprint Echo Alert** (Day 3, new Auth blocker) — full history, last occurrence's resolver,
   3-step action path, and the closer: *"Don't let this be Sprint 5 of the same cycle." ← the demo moment.*
3. **MCP from IDE** — *"What recurring blockers should I expect?"* answered without opening Jira.

Full scripts: [`../05-product/echo-mvp/03-demo-script.md`](../05-product/echo-mvp/03-demo-script.md).

## Judging fit (20% × 5, as argued in the conversation)
- **Innovation:** cross-sprint memory claimed unoccupied (verify — see Risks). Judges have never seen Jira do this.
- **Implementation:** deterministic pattern engine over Forge Storage + Graph traversal. No NLP. Traceable chains.
- **Impact:** every Scrum team experiences Groundhog-Day sprints; tens of millions of users.
- **Design:** Remember→Recognize→Respond mental model; comes *to* you (alerts), not a dashboard.
- **Presentation:** emotional arc — show the repeated retro action, then ECHO catching its recurrence.

## Bonus prizes (all 4)
🤖 Best Agent (agent *is* the product; proactive alerts) · 🔌 Best MCP (`echo:getSprintMemory`,
`echo:getPatterns`, `echo:getEscalationPath`) · 🕸️ Best Teamwork Graph (attribution impossible
without it) · 🛒 Best Marketplace (useful to any Scrum team; publish before deadline — confirm date).

## Build shape (detail in `../06-execution/04-echo-build-plan.md`)
Day 1 scaffold+storage+queries · Day 2 REMEMBER snapshots · Day 3 RECOGNIZE (5→3 patterns if behind)
· Day 4 RESPOND agent/skill/brief · Day 5 MCP + video · Day 6 polish/submit.

## Key risks (see `../04-decision/03-risks-and-open-questions.md` §ECHO)
Seeding credible 6-sprint history for demo/judging · capturing retro actions without NLP ·
snapshot completeness from curated queries (≤25 rows) + REST · "zero competition" is unverified.
