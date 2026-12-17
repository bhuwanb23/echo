# I — Tempo: Unexpected-Work Detector (Runner-up 1)

**Status:** Runner-up. Pick instead of Signal only if notification data access proves awkward in practice.

## The pain
Sprints fail because of work nobody planned: interrupt tickets, the "quick fix" that ate three days,
support escalations. Jira tracks the plan; nothing tracks plan-vs-actual in real time.
(Framing from Sachs' kepton model: *planons* = planned, *workons* = actual work, *stuckons* = blockers.)

## What it does (deterministic, curated-query friendly)
1. At sprint start, snapshot scope via Jira REST (issues, points, assignees).
2. Monitor scope injections (mid-sprint adds), assignee changes, unplanned blockers.
3. Contextualise via the graph: *"PROJ-45 was added by Sarah (Team Nova PM); linked Goal X is at-risk."*
4. Threshold alert — **Sprint Drift Alert**: *"⚠ 35% of sprint capacity is now unplanned. Here's what changed, who drove it."*
5. Chat: *"How much of our sprint is unplanned?"* → evidenced answer.

## Why it's distinct
In-flight drift ≠ pre-release blast radius ≠ quarterly OKR dashboards. Overlaps neither saturated space.
Category: Software Teams, or Business Teams (PMs feel it most).

## Trade-offs vs Signal
- Pain is sprint-cadenced (felt at planning/retro), not hourly — demo needs a staged mid-sprint scenario.
- Snapshot/diff machinery is more stateful than Signal's per-user scoring.
- Still shares Signal's engine DNA: deterministic, curated queries, brief/alert delivery, all 4 bonuses.
