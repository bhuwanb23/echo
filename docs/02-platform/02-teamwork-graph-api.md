# Teamwork Graph API — Real Constraints

> ⚠️ **Read before designing any query strategy.** The distinction below gated the entire pivot.

## Two different things (don't conflate them)

| | **Curated queries** | **Full / persisted Cypher queries** |
|---|---|---|
| Status | **Preview** (since ~15 Oct 2026 changelog; curated-queries page updated 25 Sep 2026) — "available to anyone, same support as GA" in practice | **Early Access Program (EAP)** — registration/approval required |
| Availability | Usable today, incl. on free sites in tests; teams live at org level, not site level | Only for approved apps, test orgs only |
| Shape | Typed GraphQL root fields Atlassian defines (e.g. `atlassianUserAssignedJiraWorkItems`) | Arbitrary Cypher/graph traversal you author |
| Limits | **≤25 rows per page**; one permission scope per object type | Varies; EAP-gated |
| Runs as | **The current user** — Forge apps cannot call the Graph API "as the app" | Same user-context constraint |

**Design rule: build on curated queries only.** Any plan needing arbitrary multi-hop Cypher
(e.g. "walk all downstream microservices") is blocked without EAP approval — apply early if you want it,
but never put it on the critical path. *(Verify current status on Atlassian's Forge changelog/docs at build time.)*

## Scopes (as reported)

Apps calling the Graph API require e.g. `read:graph:jira` / `read:graph:confluence`
(and per-type scopes like `read:graph:issue:jira`, `read:graph:team:atlassian` appear in curated-query docs).
These can grant org-wide visibility — still mediated by end-user permissions, but expect security review scrutiny.

## Confirmed-working curated queries (from sweep)

| Query | Returns |
|---|---|
| `atlassianUserAssignedJiraWorkItems` | Work assigned to a person (status, due date, reporter) |
| `jiraWorkItemComments` | Who commented on each open item |
| `atlassianUserContent(roles: [CREATED])` | Pages a user created |
| `confluencePageContributors` | Who else wrote those pages |
| `teamworkGraph_teamActiveProjects` | Active projects for a team |
| `teamworkGraph_teamUsers` | Users on a team |
| `teamworkGraph_userTeams` | Teams a user belongs to |
| `teamworkGraph_userManager` | A user's manager |
| `teamworkGraph_userDirectReports` | A user's direct reports |

## What the graph connects (for opportunity design)

Jira work items/projects, Confluence content, JSM requests, Loom videos/meetings, Goals, Teams,
Slack messages, Google Drive files, GitHub PRs/repos — with relationships like
"work item links external commit", "external conversation mentions work item",
"user member of conversations", branches/builds/commits. Connector data exists,
but **your access to it is via the curated set above** (plus Jira/Confluence REST where needed).

## Implications per opportunity

- **Illusion to avoid:** "deterministic BFS/Cypher over the whole graph" (several blast-radius repos
  claim this — EAP-gated in reality, or they mean curated chaining).
- **Reality to design for:** chain a handful of curated calls (≤25 rows each) + REST, join in your action code.
  Multi-hop ≠ arbitrary graph query; it's sequential curated lookups with your own joins. That's fine —
  Signal/Tempo/Compass scoring only needs user→team→assigned-work→commenters/contributors joins.
