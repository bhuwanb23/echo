# Signal — Scoring Algorithm (draft rubric, deterministic)

> Status: **draft to be tuned during build.** Structure below is what the research converged on:
> transparent rules, each adding points, each generating a fragment of the explanation string.
> No ML, no NLP classification. Thresholds → High / Medium / Low / Noise. Tune weights against a seeded demo inbox.

## Inputs per notification/activity item
Issue key/summary, actor, event type (assigned, commented, status change, mentioned, due…),
assignee, team(s) of actor & assignee, linked issues (blocks/relates), projects, page contributors.

## Data joins (curated queries + REST)
- `atlassianUserAssignedJiraWorkItems` — is this mine / my team's?
- `teamworkGraph_teamUsers`, `teamworkGraph_userTeams` — actor/assignee team overlap with me
- `teamworkGraph_teamActiveProjects` — is the item in my team's active project?
- `jiraWorkItemComments` — who acted; teammate or stranger?
- `atlassianUserContent(CREATED)` + `confluencePageContributors` — shared-doc overlap
- Jira REST issue links — does this issue block something I own?

## Draft rule set (points are illustrative — calibrate)

| # | Rule (if true) | Pts | Explanation fragment |
|---|---|---|---|
| R1 | Issue assigned to me | +40 | "assigned to you" |
| R2 | Issue blocks (or is blocked by) an issue assigned to me | +35 | "blocks PROJ-X, assigned to you" |
| R3 | Assignee is on my team | +20 | "owned by {name} on your team" |
| R4 | Actor is on my team | +15 | "{actor} (your team) commented" |
| R5 | Issue is in my team's active project | +15 | "in your team's project {P}" |
| R6 | I contributed to / created a linked Confluence page | +15 | "you co-wrote the linked doc" |
| R7 | Direct mention of me | +25 | "you were mentioned" |
| R8 | Status moved to blocked / due < 48h on item above | +10 | "now blocked / due soon" |
| R9 | No team/project/person overlap at all | −30 | "no connection to your work" |
| R10 | Routine transition on an issue I merely watch, no overlap | −20 | "watch-only update" |

**Bands (draft):** ≥50 High · 25–49 Medium · 1–24 Low · ≤0 Noise (collapsed, still auditable).
Every band assignment stores matched rule IDs → renders the one-line *why*.

## Worked example (the demo's money shot)
> 🔴 **PROJ-123 "Auth migration" — assigned to you; blocks PROJ-98 (yours); Sarah (your team) commented "API freeze moved up."**
> 47 notifications → 3 High. The other 44: collapsed, each with its reason ("watch-only", "other team's project"…).

## Anti-toy safeguards (from the risk review)
- At least the R2/R5/R6 relational rules must fire in the demo data — prove the chain, not just assignment.
- Show an audit trail (rule hits per item) in at least one explainability moment (chat follow-up: *"Why is this High?"*).
- Handle ≤25-row paging explicitly; never silently truncate without noting "showing top N by score."
- All lookups run as the current user — scores must never leak items the user can't see in Jira.
