# MVP Scope — Signal (cut ruthlessly)

## In (the whole product)
1. Fetch a user's recent Jira notifications/activity (explicit `action`s — spike Day 1, see risks).
2. Resolve relationships via curated Teamwork Graph queries + Jira REST links:
   assignee, team membership, team projects, commenters, page contributors.
3. Deterministic scoring rubric with a one-line human explanation per item
   (rubric draft: `signal-mvp/01-scoring-algorithm.md`).
4. **Daily Signal Brief**: High/Medium today, Noise collapsed with reasons. Delivered in Rovo chat
   (primary), Confluence page / Jira panel (secondary).
5. `rovo:mcp` tool(s): "what should I pay attention to?" callable from Studio agents + external clients.
6. `rovo:skill`: `notification-triage` — ordered steps, rubric, brief format, error recovery.

## Out (explicitly deferred)
- Scheduled push delivery (cron/email/Slack) — on-demand brief is enough for the demo; add if time.
- User-tunable weights / custom rules UI.
- Browser/notification-centre replacement UI; muting/unmuting Jira notifications on user's behalf.
- Non-Jira sources (Slack/Teams/email triage) — graph *relationships* may reference them; triaging
  those inboxes is a v2.
- Any Cypher/EAP dependency. Any NLP classification step. Any dashboard/reporting page.
- Marketplace polish beyond a listable basic listing (bonus-chasing must not eat the build).

## Definition of done (MVP)
A judge's test org (or ours, seeded noisy): open chat → ask → brief returns ≤1 min,
every High item carries a correct, specific *why*, and the same answer is reachable via MCP from Cursor.
