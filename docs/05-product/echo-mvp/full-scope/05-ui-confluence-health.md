# Full Scope §11–13 — UI Kit Modules, Confluence Retro Parser, Health Score

## §11 UI Kit modules (in-product ≠ dashboard)
**`jira:issuePanel` (echo-issue-panel):** hidden when issue in no pattern (no clutter); else compact
badges from `echo:issue-index:{issueKey}` only (zero render-time API calls):
`🔁 Recurring Blocker — Auth Squad (5/8)` · `📦 Carry-Over — 4 consecutive sprints (43 days)` ·
`📥 Scope injection — Product (chronic, 6/8)` + **[Ask ECHO →]**.
**`jira:projectPage` (echo-project-page):** ECHO tab in project nav → header + health score,
text velocity sparkline (`████▓▓░░ 64%`), **8-row pattern table** (status 🔴Active/🟢Clear, trend
▲▼─, count "5/8", top entity), last-snapshot line, [Run Snapshot Now][Configure][Ask ECHO →].
**`jira:adminPage` (echo-admin-page):** auto team mapping (editable), threshold sliders per pattern,
window selector 4–12, tracking-issue selector, Scrum Master selector, retro Confluence space key,
[Seed Demo Data], [Clear All Data].

## §12 Confluence retro parser (structural ADF only — no NLP)
Read ADF body → find `table` nodes → header-row keyword scan
(action/item/commitment/owner/who/status) → rows to `{text, owner, status}` (+ relatedPattern if tagged)
→ store in snapshot `retroActions[]` with `source:"confluence"`. No matching table ⇒ empty +
manual-entry fallback (`addRetroAction`). Zero false positives: table found or not.

## §13 Health score algorithm
```
score = 100
per active pattern: critical −20 | high −12 | medium −6
trend modifier: worsening −3 | improving +2
score = clamp(score, 0, 100)
```
Severity: **critical ≥6/8 · high ≥4/8 · medium ≥3/8**. Worked example (seeder): health **28/100** at Sprint 45/46 forecast.
