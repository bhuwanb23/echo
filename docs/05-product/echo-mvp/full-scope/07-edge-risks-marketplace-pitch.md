# Full Scope §19–24 — Edge Cases, Win Case, Risks, Marketplace, Pitch

## §19 Edge cases (build these behaviours)
| Case | Handling |
|---|---|
| <3 sprints data | Show what's available; "insufficient history (need ≥3)" |
| No blocker links | Patterns 1/5/8 = "clear", not error |
| User in no Graph team | Fallback: board/project membership inference |
| Sprint with 0 issues | Skip snapshot, log warning |
| Storage 32KB/key | Pre-aggregated snapshots ~<5KB; split blockers/injections sub-keys if over |
| Graph empty for user | Store "Unknown Team"; pattern works unattributed |
| Retro page, no table | Fallback message → manual `addRetroAction` |
| Multiple boards/project | Snapshot per board, distinct team IDs |
| Active sprint (no end date) | "In-progress snapshot", now() for timing |
| No access to queried team | Catch 403 → "You don't have access to that team's data" (user-context) |
| Deliberate re-planning vs stuck carry-over | Indistinguishable — documented known limitation |
| API rate limits | Exponential backoff in `pagination.ts`, max 3 retries |

## §20 Why it wins (20% each) / §21 Bonus evidence
- **Implementation:** 12 actions, 8 rules, persistent Storage memory, Graph routing, scheduler, MCP,
  UI panels, Confluence integration — 5+ Forge module types, not an LLM wrapper.
- **Design:** agent-first + Issue Panel in-context + Project Page in-product; structured
  pattern→evidence→action; health score at a glance. No external dashboard.
- **Impact:** every Scrum team / tens of thousands of Jira instances; research figures cited
  ($47K/dev/yr switching, 23-min recovery, 40% loss — re-verify before submission).
- **Innovation:** claimed zero cross-sprint pattern / org-routing competitors ("verified Dec 17, 2026" — re-verify Day 1).
- **Presentation:** seeder 10s → 8 patterns <2 min → full demo ~2:30.
- **Bonuses:** 🤖 Best Agent (12 actions + SKILL + proactive trigger) · 🔌 Best MCP (5 actions, IDE use) ·
  🕸️ Best Teamwork Graph (6 curated queries; REACH impossible without it) · 🛒 Best Marketplace (universal, admin config).

## §22 Risk register (full)
Scheduler unreliable (Med/High → manual snapshot backup + post-sprint prompt) · rate limits (Low/Med →
pagination/backoff/pre-aggregate) · Graph empty (Med/Med → Unknown Team) · Storage 32KB (Low/Med → split) ·
**no judge data (High/Critical → seeder Day 1)** · UI Kit limits (Med/Low → badges/tables only) ·
unstructured retro pages (Med/Low → manual fallback) · engine speed (Low/Med → 8 summaries, not raw) ·
Marketplace review >5d (Med/Med → submit Day 1, include ticket if pending) ·
Autopsy/OnceBitten/ContextHeal confusion (Med/Med → lead "cross-sprint + org-wide").

## §23 Marketplace listing
**ECHO — Cross-Sprint Pattern Detection** · tagline *"Break the loop. Detect recurring sprint
failures before they repeat."* · Category: Project Management · Jira Software Cloud · Free ·
Bullets: 8 patterns · org-wide resolver routing · retro follow-through · velocity forecast ·
agent + MCP in IDE + Issue Panels.

## §24 Pitch (60 seconds — voiceover script essence)
Same-sprint-for-six-months → Auth blocks/Product injects/Dana unblocks/retro forgotten →
Jira treats every sprint as day one → ECHO snapshots *structure* (who blocked/injected/resolved,
how long, which team) → 8 sprints × 8 deterministic rules, zero NLP → alert + route to the person
who breaks the loop → novel problem? org search (Falcon→Ravi) → agent + MCP + issue panel +
retro accountability → *"No other tool does this. We checked."* (⚠️ soften if re-verification differs.)
