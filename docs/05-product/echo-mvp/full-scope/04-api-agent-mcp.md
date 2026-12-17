# Full Scope §8–10 — APIs, Rovo Agent (12 actions + SKILL.md), MCP (5 actions)

> Technical strings below are the locked *intent*; user note: technical files may change during build — verify live.

## §8 API calls (exhaustive)
**Jira Agile REST:** `GET /board?type=scrum` (50/pg) · `/board/{id}/sprint?state=closed,active` (50/pg) ·
`/sprint/{id}` dates · `/sprint/{id}/issue?maxResults=100` (100/pg) · `/board/{id}/configuration` (board→project).
**Jira REST v3:** issue detail (`fields=issuelinks,assignee,reporter,created,resolutiondate,status,summary,story_points,sprint`) ·
changelog · `POST …/comment` (ECHO alerts) · search/JQL fallback.
**Confluence:** `GET /wiki/api/v2/pages/{pageId}?body-format=atlas_doc_format` · page properties.
**Teamwork Graph:** `userTeams` · `teamUsers` · `userManager` · `userDirectReports` · `teamActiveProjects` ·
`atlassianUserAssignedJiraWorkItems` · `jiraWorkItemComments` · `atlassianUserContent(CREATED)` · `confluencePageContributors`.
**Forge Storage:** set/get · `query().where('key').startsWith(prefix)` · delete (window cleanup).

## §9 Rovo agent — complete
**Identity:** ECHO — direct, evidence-based, no fluff. Always lead with the number; always end with an action.

| # | Action | Input → Output |
|---|---|---|
| 1 | `snapshotSprint` | boardId/teamName (+sprintId) → summary + patterns |
| 2 | `getPatterns` | teamId → ranked patterns + evidence + trends |
| 3 | `getPatternDetail` | teamId+patternType → full history/people deep-dive |
| 4 | `findResolver` | blockerTeamName → top-3 org resolvers + stats |
| 5 | `getSprintForecast` | teamId → predicted %, risks, trend comparison |
| 6 | `addRetroAction` | team/sprint/text/patternType/owner → stored commitment |
| 7 | `linkRetroPage` | team/sprint/confluencePageId → parsed retro actions |
| 8 | `getTeamHealth` | teamId → health 0–100 + statuses + velocity |
| 9 | `compareTeams` | teamId1+teamId2 → side-by-side (director view) |
| 10 | `seedDemoData` | — → full demo dataset |
| 11 | `configure` | teamId + config → updated thresholds/settings |
| 12 | `clearData` | teamId/"all" → data removed |

**SKILL.md (folder `skills/echo/`, name `echo-pattern-detection` ≤55 chars):** routing rules per question
type (patterns→`getPatterns` ranked; blocker help→`findResolver` top-3; forecast→`getSprintForecast`;
setup→board→configure→snapshot→show; "demo/seed"→`seedDemoData`+`getPatterns` Horizon Squad);
response block format `[ICON] Name — severity trend > summary > Evidence: … > Action: …` with icons
🔁📥🔄📉🧑📦⏰🕸️ and arrows ▲▼─🆕; principles: lead with number, end with action, never speculate
WHY, **never parse prose** (descriptions/comments), structured blocks not paragraphs; no-patterns
response: *"No recurring patterns … Your team is breaking the loop."* Health formula in `05-…§13`.

## §10 MCP server (one `rovo:mcp`, 5 actions)
`getPatterns · getPatternDetail · findResolver · getSprintForecast · getTeamHealth`
IDE prompts: *"What's dragging my team's sprints?" / "Who resolved Payments blocks?" /
"Will we finish this sprint?" / "How healthy is Horizon Squad?" / "Tell me about the Auth blocker pattern"*
