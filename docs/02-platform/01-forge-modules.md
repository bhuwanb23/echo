# Forge Modules — What We Can Declare

> From the technical sweep. Verify against current Forge docs at build time (module names/scopes drift).

## Relevant modules

| Module | What it is | Notes |
|---|---|---|
| `rovo:agent` | Configurable Rovo agent that follows a prompt and can call actions/skills | The agent itself; prompts differ from Rovo Studio (no-code prompts don't transfer 1:1) |
| `rovo:skill` | Packages reusable instructions + reference files + action dependencies | Use when instructions apply to a *task type*, coordinate multiple actions in order, or need branching/validation/error-recovery. `source.dir` → folder with `SKILL.md`; YAML frontmatter **name must match parent folder**, ≤55 chars |
| `action` | Lets the agent perform a specific task (e.g. call an API) | Every data fetch the agent needs is an action — see `03-rovo-agents-and-mcp.md` |
| `rovo:mcp` | Exposes actions as MCP tools for Rovo Studio custom agents **and** external MCP clients (Claude Desktop, Codex, Cursor) | **Max one `rovo:mcp` module per app.** Each call respects the invoking user's permissions |

## Manifest rules worth remembering

- `app.rovo` metadata is **required** when the manifest defines a `rovo:skill` or `rovo:mcp` module.
- **One `rovo:mcp` per app** — design the tool surface deliberately; you can't just add a second.
- Teamwork Graph access needs a scope per object type, e.g. `read:graph:issue:jira`,
  `read:graph:team:atlassian` (exact forms in `02-teamwork-graph-api.md`).
- Render/deployment note (workspace constraint): bind HTTP servers to `0.0.0.0:$PORT`;
  filesystem is ephemeral — Forge apps are hosted by Atlassian, but any companion service isn't.

## Our intended module set (Signal)

`rovo:agent` (triage agent) + `action`s (fetch notifications/activity, graph lookups, render brief)
+ `rovo:skill` (`notification-triage` — ordered steps + scoring rubric + error recovery)
+ `rovo:mcp` (expose "what should I pay attention to?" + brief retrieval as tools).
Full draft in [`../05-product/signal-mvp/02-architecture-and-manifest.md`](../05-product/signal-mvp/02-architecture-and-manifest.md) — to be filled during build.
