# Full Scope §5–6 — Architecture & Six Flows

## §5 System (Forge app)
Scheduler (daily, checks closed sprints) → **Snapshot Engine** (Agile API + REST changelogs/links +
Teamwork Graph → Forge Storage) → **Pattern Engine** (current + last 7 snapshots; 8 rules; trend
▲▼─; severity ranking) → **Resolver Index Engine** (blockerTeam → resolver person) → surfaces:
**Rovo Agent** (12 actions) · **MCP Server** (5) · **Issue Panel** (UI Kit) · **Project Page** (UI Kit) ·
**Confluence Retro Reader** · **Admin Page** (config UI) · **Demo Seeder** (3 teams, 8 sprints).

## §6 Flows
**A. Snapshot (scheduled/manual):** daily scheduler → list boards → sprint closed & ended ≤24h →
fetch issues paginated; per issue: changelog (post-start additions), links ("is blocked by" →
assignee → Graph team), `resolutionDate` (late flag), carry-over check vs prior snapshot →
aggregates (committed/completed/rate, blockers[], injections[], late %, carryOvers[]) → write
snapshot → update resolver index → Flow B.

**B. Pattern detection:** load 8-snapshot window → per pattern: rule → severity (≥5/8 high,
≥3/8 medium in flow text; §13 refines critical ≥6/8) → trend (halves 1–4 vs 5–8) → evidence +
action path → Pattern-3 retro cross-check → rank (severity, then worsening) → write
`patterns:latest` **and** `patterns:history:{sprintId}` → alert comment on tracking issue (+ agent push if available).

**C. Resolver lookup (REACH):** `findResolver("Payments")` → search org index by blockerTeamName →
rank count → avgDuration → recency → top 3 with name/team/count/avg time/last sprint/manager.

**D. Confluence retro integration:** *"link retro page RETRO-45 to Sprint 45"* → fetch page (REST,
ADF) → find `table` nodes, header keywords (action/item/commitment/owner/who/status) → rows →
`retroActions[]` {text, owner, relatedPattern} → no table ⇒ manual-entry fallback prompt.
*Structural ADF parsing only — no NLP.*

**E. Issue Panel:** open issue → check `echo:issue-index:{issueKey}` (no render-time API calls) →
absent ⇒ panel hidden; present ⇒ compact badges (carry-over / recurring blocker / injection) + "Ask ECHO →".

**F. Project Page:** project → ECHO tab → load team's latest patterns → 8-row table
(status 🔴/🟢, trend, "5 of 8", top entity) + health score 0–100 + text velocity sparkline
(`████▓▓░░`) + [Run Snapshot Now] [Configure] [Ask ECHO →]. *In-product page, explicitly not a dashboard.*
