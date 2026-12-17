# Rovo Agents & MCP — Capabilities and Limits

## The critical limit

> **A Forge-based Rovo agent has no automatic access to the search/knowledge plugins
> that native Atlassian agents have.** Retrieval must be built explicitly.

Concretely:
- Custom app data ⇒ a dedicated **`action`** per fetch. No action = agent can't see it.
- Standard Jira/Confluence content *can* be attached as a knowledge source via the Rovo admin
  panel — but that's an **admin-side configuration step**, not something your manifest guarantees.
- **Rovo Studio (no-code) prompts do not transfer 1:1 to Forge agents.** Prompt-engineer for Forge.

**Design consequence:** never write "the agent knows your Confluence" in a spec. Write the action list:
fetch notifications → resolve assignees/teams → fetch comments/contributors → score → render brief.

## MCP exposure (`rovo:mcp`)

- Exposes your `action`s as tools callable by Rovo Studio custom agents **and external MCP clients**
  (Claude Desktop, Codex, Cursor) — admins connect them.
- Every call **respects the invoking user's permissions** on the site. No privilege escalation via MCP.
- **At most one `rovo:mcp` module per app.** `app.rovo` metadata required when present.
- Bonus angle: an MCP demo ("ask from Cursor, no Jira tab open") is a strong presentation beat.

## Skills (`rovo:skill`)

Use a skill when instructions are task-scoped and procedural: multiple actions in a specific order,
branching steps, validation, error recovery. (Our triage rubric + brief format is a textbook fit.)
`SKILL.md` frontmatter name = parent folder name, ≤55 characters.

## Bonus-prize mapping (all four, as targeted by the final recommendation)

| Bonus prize | Earned via |
|---|---|
| Best Agents | `rovo:agent` with real triage actions + `rovo:skill` for composition |
| Best app with Atlassian MCP | `rovo:mcp` exposing attention/brief queries to Studio + external clients |
| Best Teamwork Graph integration | Curated-query chains forming the scoring engine's relationship data |
| Best Marketplace published app | Narrow scope ⇒ actually finishable and listable |
