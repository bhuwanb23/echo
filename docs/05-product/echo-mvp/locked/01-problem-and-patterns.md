# Locked Spec §1–4 — Problem, Signals, Five Patterns

## §1 Problem: The Groundhog Day Problem
Scrum teams repeat the same sprint failures for months: same team blocks you, same PM injects
scope mid-sprint, retro actions forgotten by Monday. **Jira has zero cross-sprint memory.**

Why it persists: (a) each sprint is isolated — no comparison engine; (b) retro actions live in
Confluence pages nobody reopens; (c) whoever fixed a similar blocker 3 months ago is invisible;
(d) humans can't spot slow structural patterns across 6+ sprints.

Personas: **Primary** Scrum Master / Eng Manager (2-week sprints) · **Secondary** Tech Lead
(repeatedly blocked, doesn't know why it's always the same team) · **Tertiary** Director/Head
of Eng (org-wide systemic drag).

## §2 What ECHO is
> A Rovo agent that detects recurring failure patterns across your sprints and routes you to the
> fix before the cycle repeats.

| Verb | Meaning | Example |
|---|---|---|
| **RECALL** | Recurring problem → history + who fixed it last time | "Auth Squad blocked you in 4 of your last 6 sprints. Last resolved by Dana in Sprint 41 (2.3 days)." |
| **REACH** | Novel problem → who across the org solved similar | "New blocker from Payments. Team Falcon resolved a Payments blocker in Sprint 38. Contact: Ravi." |
| **RESPOND** | Proactive sprint-boundary alert → forecast + top risks | "Sprint 47 forecast: 68% completion. Top risk: scope injection from Product (3-sprint streak)." |

**Not:** a dashboard (comes TO you) · NLP-dependent (structural signals only) · single-sprint
(the point is cross-sprint) · retro replacement (it's retros' missing accountability layer).

## §3 Structural signals (deterministic, no text parsing/sentiment/classification)
| Signal | Source |
|---|---|
| Blocker link created ("is blocked by") | Jira issue links — who blocked whom |
| Blocker issue assignee | Jira fields — who resolved the block |
| Blocker assignee's team | `teamworkGraph_userTeams` |
| Blocker duration | Link-created → blocker-resolved timestamps |
| Issues added after sprint start | Jira Agile API: sprint start vs issue `created`/changelog |
| Injected issue reporter + reporter's team | Jira fields + `teamworkGraph_userTeams` |
| Sprint velocity | Completed / committed (points or count) |
| Comment count + comment authors' teams | Jira REST / `jiraWorkItemComments` + Graph |
| Assignee of resolved issues | Jira fields — who's actually fixing |
| Sprint start/end dates | `GET /rest/agile/1.0/sprint/{sprintId}` |
| Manager chain | `teamworkGraph_userManager` — escalation path |

## §4 Five deterministic patterns (exact trigger rules — build these verbatim)
1. **Recurring External Blocker** — same `blockerTeam` in ≥3 of last 6 sprints.
   Alert template names count, avg resolution, last resolver+sprint. Action: resolver profile +
   blocker issue links + suggest tagging that team's lead in planning.
2. **Chronic Scope Injection** — same `injectorTeam`/individual adds post-start issues in ≥3 of last 6.
   Alert: sprints/count/avg-per-sprint/primary injector. Action: injected-issue links + injector's manager.
3. **Retro Action Not Followed Through** — *locked rule:* pattern detected in Sprint N **and** N−1
   **and** a retro action was stored for it. Action: surface original retro text + repeated evidence.
4. **Velocity Decay** — completion rate declined ≥3 consecutive sprints. Action: link top drag source
   (correlating pattern from 1/2).
5. **Bottleneck Person** — same individual is resolver on blocker issues in ≥3 of last 6 sprints.
   Alert: "sole resolver … single point of failure." Action: resolution history + cross-training suggestion.

> No ambiguity, no model calls. Every alert = pattern name → evidence (count + sprint IDs) → action path.
