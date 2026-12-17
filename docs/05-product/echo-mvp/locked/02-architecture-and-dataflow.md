# Locked Spec §5 — Architecture & Data Flow

```
FORGE APP
  SCHEDULER (recurring) ──▶ SNAPSHOT GENERATOR (sprint close; Jira Agile API + Teamwork Graph
        │                            → writes Forge Storage)
        │                    FORGE STORAGE: sprint snapshots (6+) + org resolver index
        │                            │
        │                    PATTERN ENGINE (5 rules; current vs stored → detected[])
        └──────────┬───────────────┴──────────────┐
                   ▼                              ▼
        ROVO AGENT (RECALL/REACH/RESPOND)   MCP SERVER (IDE exposure)   SEEDER (demo data)
```

## Step A — Snapshot (scheduled or manual)
1. Scheduler → Snapshot Generator. 2. Jira Agile API: board → recently completed sprint.
3. Fetch that sprint's issues + links + changelogs. 4. Per blocker link: assignee → Graph team.
5. Per issue: `created` > sprint `startDate` ⇒ scope injection → reporter's team.
6. Velocity = completed/committed. 7. Write `echo:team:{teamId}:sprint:{sprintId}`.
8. Update org resolver index `echo:org:resolver:{resolverTeamId}`.

## Step B — Pattern detection (after snapshot, or on-demand)
1. Load current + last 5 snapshots. 2. Run 5 rules (§4 in `01-…`). 3. Store results at
`echo:team:{teamId}:patterns:latest`. 4. If scheduled: format alert → agent message or comment
on the team's designated "ECHO" issue.

## Step C — Agent interaction (on-demand actions; detail in `04-…`)
- *"What patterns is ECHO seeing?"* → `getPatterns`
- *"Who can help with a Payments blocker?"* → `findResolver` (org index)
- *"What's our sprint forecast?"* → `getSprintForecast`

## Step D — MCP (passive)
IDE client asks *"What's blocking my team this sprint?"* → MCP routes to `getPatterns` → same data.

Implementation notes locked in passing: pre-aggregate at snapshot time (engine compares summaries,
not raw issues — speed); batch/paginate issue fetches (rate limits); Forge Storage value-size
limit may require splitting large snapshots across keys (see Risks §16 in `06-…`).
