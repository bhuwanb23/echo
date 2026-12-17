# ECHO MVP — Sprint Snapshot Schema (REMEMBER)

> ⚠️ **Superseded in detail by [`locked/03-storage-schema.md`](locked/03-storage-schema.md)** (locked key/value schema). Kept for field-provenance rationale.

> Storage: **Forge Storage** (key-value, persisted per app installation; no external DB).
> One snapshot per sprint per team, written at sprint close. RECOGNIZE only ever compares snapshots.

## Schema (as proposed in the conversation)

```json
{
  "sprintId": "SPRINT-47",
  "team": "Checkout Squad",
  "snapshotDate": "2026-12-13",
  "scopeAtStart": ["SHOP-101", "SHOP-102", "SHOP-103"],
  "scopeAtEnd":   ["SHOP-101", "SHOP-102", "SHOP-103", "SHOP-109", "SHOP-110"],
  "scopeInjections": [
    { "issue": "SHOP-109", "addedBy": "pm-sarah", "addedByTeam": "Team Nova",
      "dayAdded": 3, "type": "bug" }
  ],
  "blockers": [
    { "blocked": "SHOP-102", "blockedBy": "AUTH-204", "blockerTeam": "Auth Squad",
      "daysBlocked": 4, "resolved": true, "resolvedBy": "raj-auth" }
  ],
  "velocityPlanned": 34,
  "velocityActual": 21,
  "unplannedWorkPercent": 28,
  "retroActions": [
    { "action": "Set up weekly sync with Auth Squad", "status": "not_tracked" }
  ]
}
```

## Field provenance (how each field is actually obtained — build checklist)
| Field | Source |
|---|---|
| scopeAtStart / scopeAtEnd / injections (issue, day) | Jira REST sprint issue history (snapshot at sprint start = baseline; diff at close) |
| addedBy | Issue history actor; **addedByTeam via `teamworkGraph_userTeams`** |
| blockerTeam (cross-team?) | `teamworkGraph_teamUsers` — blocker assignee's team vs owning team |
| daysBlocked / resolvedBy | Issue link + status history; resolver = who transitioned/acted (`jiraWorkItemComments` as corroboration) |
| velocityPlanned/Actual, unplanned % | Sprint estimate sums (planned = at start; actual = completed) |
| retroActions | ⚠️ **Hardest field** — see Risks: needs structured capture, not free-text NLP |
| team scope | `teamworkGraph_teamActiveProjects`, `atlassianUserAssignedJiraWorkItems` |

## Design notes / open build decisions
- **Snapshot trigger:** sprint-close event if available, else manual/scheduled action — decide Day 1 spike.
- **Backfill:** judges/demo need ≥3–6 snapshots on day one. Historical sprints must be reconstructable
  via REST (closed-sprint issues, changelogs) *or* seeded. Never fake timestamps in demo data.
- **Retro actions without NLP:** structured form/fields at capture time (action text + linked team/person
  + target sprint), stored verbatim; follow-through check = pattern recurrence (Pattern 3), not text analysis.
- **Retention/querying:** key by `team + sprintId`; RECOGNIZE reads last ≤6 snapshots for that team only.
- **Privacy:** snapshots store issue keys/ids/names already visible to the invoking user; all reads user-context.
