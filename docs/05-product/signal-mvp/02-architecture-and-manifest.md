# Signal — Architecture & manifest.yml (build-time spec)

> ⚠️ Placeholder spec from the research phase: module/scope *shape* is settled; exact names/strings
> must be confirmed against live Forge docs during the build (see `../../02-platform/01-forge-modules.md`).

## Module sketch

```yaml
# illustrative only — verify every key against current Forge documentation
modules:
  rovo:agent:            # the triage agent (custom prompt for Forge, not Rovo Studio)
    - key: signal-agent
  rovo:skill:            # notification-triage: ordered fetch→join→score→brief steps + rubric + error recovery
    - key: notification-triage
      source:
        dir: skills/notification-triage   # SKILL.md frontmatter name == folder name, ≤55 chars
  rovo:mcp:              # exactly ONE per app; exposes actions as MCP tools (Studio + external clients)
    - key: signal-mcp
  action:                # every data fetch is an explicit action (agent has no implicit knowledge access)
    - key: fetch-activity
    - key: resolve-relations
    - key: score-notifications
    - key: render-brief
app:
  rovo: {}               # required when rovo:skill / rovo:mcp present
```

## Query/action chain (per brief request)
1. `fetch-activity` — recent notifications/activity for the invoking user (Jira APIs via actions).
2. `resolve-relations` — curated Graph joins (≤25 rows/page, user-context):
   `atlassianUserAssignedJiraWorkItems` → `teamworkGraph_userTeams`/`teamworkGraph_teamUsers`
   → `teamworkGraph_teamActiveProjects` → `jiraWorkItemComments`
   → `atlassianUserContent`/`confluencePageContributors` + Jira REST links (blocks).
3. `score-notifications` — deterministic rubric (`01-scoring-algorithm.md`); keep rule-hit audit.
4. `render-brief` — Daily Signal Brief to chat (primary) / Confluence page or Jira panel (secondary).

## Scopes (confirm exact strings in docs)
Per-object-type Graph scopes as documented for curated queries (e.g. `read:graph:issue:jira`,
`read:graph:team:atlassian` family) + the Jira/Confluence read scopes the actions need.
Least-privilege: request only object types the chain above touches.

## Constraints checklist (from `../../02-platform/`)
- [ ] No Cypher/persisted queries (EAP) on the critical path.
- [ ] ≤25-row pages handled; truncation surfaced, never silent.
- [ ] All calls run as the invoking user; no app-context Graph calls.
- [ ] One `rovo:mcp` module; `app.rovo` metadata present.
- [ ] Skill folder name == SKILL.md `name`, ≤55 chars.
- [ ] Every agent capability backed by a declared `action`.
