# Workstreams & Cut List

## Workstreams (parallelisable after Day 1 gate)
| # | Workstream | Owns | Depends on |
|---|---|---|---|
| W1 | Data access spike + seeded demo org | Day-1 gate, demo data | — |
| W2 | Relations engine (curated joins + links) | `resolve-relations` action | W1 |
| W3 | Scoring rubric + explanations/audit | `score-notifications` | W2 |
| W4 | Brief rendering (chat; then page/panel) | `render-brief` | W3 |
| W5 | Agent + skill + MCP wiring | manifest, SKILL.md, prompt | W2–W4 |
| W6 | Video + submission + listing | demo script, copy | W4–W5 |

## Cut list (in order — cut from the bottom up when behind)
1. Scheduled/automatic brief delivery (on-demand only).
2. Jira panel surface (chat + Confluence brief suffice).
3. Confluence brief surface (chat-only MVP still demos perfectly).
4. Marketplace listing (bonus forfeited cleanly; never trade the demo for it).
5. Rubric rules R6/R10 refinements (keep R1–R5 chain intact — relational proof is the pitch).

## Never cut
- Day-1 verification (Devpost + Graph spike) — building on unverified premises is how teams end up as blast-radius #47.
- Explanation strings + "Why is this High?" audit — Signal's Design/Implementation edge lives here.
- 90-second loop rehearsal on seeded data — Presentation is 20% and the loop is the product.
- Permission checks — Graph scopes are broad; a leak in judging is fatal, not embarrassing.
