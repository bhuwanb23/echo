# 6-Day Build Plan (Signal MVP)

> Assumes ~6 days as cited across the research passes. Re-plan dates from *your* deadline;
> day contents matter more than calendar dates. Cut order if behind: see `02-workstreams-and-cut-list.md`.

## Day 1 — De-risk (do not skip)
- [ ] Verification checklist (`03-verification-checklist.md`): Devpost search, Graph access test on free/test org.
- [ ] Spike: fetch one user's notifications/activity via an action + REST/Graph calls; confirm paging & permissions.
- [ ] Seed demo org: noisy inbox (40+ items), 2 teams, blocking links, a shared Confluence page.
- **Gate:** if notification access is awkward → pivot decision point: Tempo (sprint snapshot/diff) reuses most planning.

## Day 2 — Relations engine
- Curated-query chain: assigned items → user teams → team users → team projects → comments/contributors (+25-row paging).
- Jira REST link traversal (blocks/relates) for R2.
- Unit-check joins against seeded data; log every call that fails user-context.

## Day 3 — Rubric & brief
- Implement deterministic scorer + rule-hit audit (`../05-product/signal-mvp/01-scoring-algorithm.md`); tune bands on seeded inbox.
- Render Daily Signal Brief (chat first; Confluence/panel if time).
- `rovo:skill` `notification-triage`: steps, rubric, brief format, error recovery.

## Day 4 — Agent + MCP surface
- Wire `rovo:agent` prompt to actions/skill; test chat Q&A incl. *"Why is this High?"*
- `rovo:mcp`: expose attention/brief queries; verify from Rovo Studio **and** an external client (Cursor).
- Permission spot-checks: user B must never see user A's items.

## Day 5 — Demo hardening
- Rehearse the 90-second loop (`../05-product/signal-mvp/03-demo-script.md`) on seeded data; fix rubric misfires it exposes.
- Record demo video (aim: finish recording by end of Day 5; Day 6 is buffer).
- Submission copy: problem → cost (verified figures only) → white-space claim (verified) → bonus mapping.

## Day 6 — Buffer & submit
- Marketplace listing minimum (if chasing that bonus) or drop it cleanly.
- Final permission/security pass; README + screenshots; submit with time to spare. No new features.
