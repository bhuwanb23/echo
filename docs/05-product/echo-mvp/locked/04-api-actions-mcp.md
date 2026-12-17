# Locked Spec §7–9 — APIs, Agent Actions, MCP

## §7 API calls (exhaustive list)
**Jira Agile / REST:**
| Endpoint | Purpose |
|---|---|
| `GET /rest/agile/1.0/board` | Find team's board |
| `GET /rest/agile/1.0/board/{boardId}/sprint` | Recent completed + active sprints |
| `GET /rest/agile/1.0/sprint/{sprintId}` | Sprint start/end |
| `GET /rest/agile/1.0/sprint/{sprintId}/issue` | All sprint issues |
| `GET /rest/api/3/issue/{issueKey}` | Links, assignee, reporter, created, status |
| `GET /rest/api/3/issue/{issueKey}/changelog` | Added-to-sprint detection (injection check) |

**Teamwork Graph (curated):** `teamworkGraph_userTeams(userId)` · `teamworkGraph_teamUsers(teamId)` ·
`teamworkGraph_userManager(userId)` · `teamworkGraph_teamActiveProjects(teamId)` ·
`atlassianUserAssignedJiraWorkItems(userId)` (fallback) · `jiraWorkItemComments(workItemId)` (heat).

**Forge Storage:** `storage.set` / `storage.get` / `storage.query().where()` (prefix scan per team).

> ⚠️ Verify exact endpoint/scope/query availability live on Day 1 — this list is the locked *intent*,
> platform strings drift (see `../../../02-platform/`).

## §8 Rovo agent
**Prompt (`rovo:agent` description):** ECHO introduces itself as a cross-sprint pattern-detection
agent offering RECALL / REACH / RESPOND; always leads with the most severe detected pattern.
**SKILL.md:** when to call each action, response formatting, persona = direct, evidence-based,
no fluff. Two locked rules: always show the count ("4 of 6 sprints"); always end with an action
path ("Here's who to talk to").

**Actions:**
| Action | Input | Output |
|---|---|---|
| `snapshotSprint` | `teamId`, `sprintId` \| "latest" | Confirmation + snapshot summary |
| `getPatterns` | `teamId` | Patterns with evidence |
| `findResolver` | `blockerTeamName` \| keyword | Org-index resolver matches |
| `getSprintForecast` | `teamId` | Velocity trend + predicted rate + top risk |
| `seedDemoData` | — | Loads 6 fake snapshots (see `05-…§11`) |
| `addRetroAction` | `teamId`, `sprintId`, `actionText`, `relatedPattern` | Stored commitment (no Confluence parsing) |

## §9 MCP exposure (one `rovo:mcp` module)
```yaml
rovo:mcp:
  - key: echo-mcp
    title: ECHO Sprint Patterns
    description: Exposes cross-sprint pattern detection from your IDE
    actions: [getPatterns, findResolver, getSprintForecast]
```
IDE prompt example: *"What's dragging my team's sprints?"* → pattern data, no Jira tab.
