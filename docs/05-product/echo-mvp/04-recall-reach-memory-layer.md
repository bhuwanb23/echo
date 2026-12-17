# ECHO MVP — Memory Layer: RECALL + REACH (structural signals only)

> ⚠️ **Superseded in detail by [`locked/`](locked/README.md)** (locked schemas/keys in `locked/03-…`, architecture in `locked/02-…`). The no-NLP / actions-not-words guardrail here remains fully in force.

> Pass-7 refinement: ECHO grows from *team* memory to *organizational* memory with two read paths
> over one store. **Form factor: Agent** (Forge Rovo agent app; this layer lives in Forge Storage).

## The two capabilities the user actually asked for
```
CAPABILITY 1  RECALL — "If this problem happened before (to us), tell me how we fixed it"
CAPABILITY 2  REACH  — "If this problem is NEW to us, find someone in the org who solved it"
```
REACH is **not a separate feature** — it's a second query/index over the same stored data.
That is why it fits the 6-day window (see build plan §v2 note in `../../06-execution/04-echo-build-plan.md`).

## ⚠️ The trap (explicitly rejected): NLP over chat/comment text
❌ Read comments → understand text → extract/classify meaning → knowledge base. **Flaky on live judge data.**
✅ Read **structural signals of what people DID** → store patterns, not text. Deterministic, cannot break.

| | Example | Reliability |
|---|---|---|
| ❌ NLP (words) | "Team discussed authentication concerns" | 🔴 fails on novel input |
| ✅ Structural (actions) | "AUTH-204 blocked 4 days; 12 comments, 3 teams; resolved by Raj after Priya was @mentioned" | 🟢 100% deterministic |

> **ECHO reads actions, not words.** (Chat/comment *counts, authors, teams, mentions, timestamps* are
> structural metadata — reading them is not NLP. Never classify sentiment/topics from message bodies.)

## Structural signals inventory (all deterministic)
| Signal | Source | Tells ECHO |
|---|---|---|
| Blocker links created | Jira issue links | Who blocked whom, which teams |
| Blocker duration | Link created → resolved timestamps | How long blocks last |
| Resolver (assignee at Done) | Issue history/status change | WHO fixed it |
| Resolver's team | `teamworkGraph_teamUsers` | Which team resolved it |
| Comment frequency | `jiraWorkItemComments` count | Escalation heat (12 comments = heated) |
| Comment authors' teams | Author → `teamworkGraph_userTeams` | How many teams involved |
| @mentions | Comment metadata | Who was pulled in |
| Scope additions post-start | Added-to-sprint date vs sprint start | Unplanned injection |
| Injector's team | Adder → `teamworkGraph_userTeams` | Where unplanned work comes from |
| Assignee changes | Issue history | Hot-potato pattern |
| Velocity trend | Points completed/sprint | Capacity trend |
| Manager chain | `teamworkGraph_userManager` | Escalation path |

## Memory schema — two indexes in Forge Storage
```
TEAM MEMORY (per team, per sprint)               ← powers RECALL
  key:   "echo:team:{teamId}:sprint:{sprintId}"
  value: { blockers:      [{issue, blockedBy, blockerTeam, duration, resolver, resolverTeam}],
           injections:    [{issue, injectedBy, injectorTeam, dayInSprint}],
           velocityPlanned, velocityActual,
           commentHeatmap:[{issue, commentCount, uniqueTeams}],
           retroActions:  [{action, status}] }        ← structured capture, no NLP (see 01-schema)

ORG MEMORY (cross-team resolution index)         ← powers REACH
  key:   "echo:org:resolver:{teamId}"               ← by BLOCKER team
  value: { blocksResolved: [{blockedTeam, resolver, avgDuration, sprintIds, count}] }
```
Write path: sprint-close snapshot writes Team Memory **and** updates Org Memory aggregates
(resolver counts/durations per blocked team). Read paths never scan raw issues — only these indexes
+ current-sprint structural reads.

## The two modes in action
**RECALL** (pattern matches *your* team memory): alert lists each occurrence
(Sprint 44 AUTH-112→3d→Raj · 45 AUTH-204→4d→Raj · 47 AUTH-389→2d→Raj · 48 NOW), count vs window,
usual resolver + manager, stale retro action, action = escalate + adopt dependency protocol.
**REACH** (no match for your team; match in org memory): *"Your team: no prior Payments interaction.
🌐 Cart Squad blocked by Payments 3× → Dana Kim avg 2.1d; Orders Squad 1× → Dana Kim 4d.
Likely resolver: Dana Kim · manager Alex Torres. ECHO will now track this pattern for your team."*

## Updated PS coverage (P1–P7 × mode)
| Problem | RECALL | REACH |
|---|---|---|
| P1 Noise | "Alert = pattern that's hit you 4× — attention" | "…involves a team causing org-wide blocks" |
| P2 Switching | Brief pre-filters by past relevance | Context delivered, no digging |
| P3 Unplanned | "Nova injected 4 sprints running" | "First Nova injection for you; Nova did this to 3 teams" |
| P4 Blocks | Full history of your blocks | Org resolution paths for new interactions |
| P5 Knowledge | "Raj fixed this last 3 times" | "Dana fixed this for 2 other teams" |
| P6 Retro | "Committed Sprint 44 — pattern continued" | — |
| P7 Patterns | Core, team-wide | Core, org-wide |

## Refined pitch (Pass 7 wording — note v2 supersession)
Pass-7 pitch: *"ECHO is your organization's memory — recurring → history; new → who solved it."*
Pass-8 (O) renames the *pitch* to pattern-detection for competition reasons; keep this wording
internal/architectural only. Specs: snapshots `01-`, patterns/alerts `02-`, demo `03-`.
