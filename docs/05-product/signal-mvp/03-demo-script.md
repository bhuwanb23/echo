# Signal — Demo Script

> The 5-minute video is 20% of the score (Presentation). The core loop is 90 seconds;
> everything else is framing. Rehearse on the *seeded* test org, not a pristine one.

## The 90-second loop (core wow)
1. **Before (15s):** Show a real-feeling Jira inbox — 47 notifications. *"Which of these actually matter to me today? I have no idea. Neither do you."*
2. **Ask (10s):** In Rovo chat: *"What should I actually pay attention to today?"*
3. **Brief (30s):** Signal Brief returns **3 High items**, each with its why:
   *"PROJ-123 is assigned to you and blocks PROJ-98 (also yours). Sarah from your team just commented…"*
   The other 44 collapsed as Noise — expand one to show its reason ("watch-only update, other team's project").
4. **Follow-up (15s):** *"Why is PROJ-123 High?"* → rule audit (R1+R2+R4+R8). Explainability, live.
5. **Everywhere (20s):** Same question from **Cursor via MCP** — no Jira tab opened. *"Same answer, from your editor."*

## 5-minute video structure
| Time | Beat |
|---|---|
| 0:00–0:30 | Hook: the 47-notification inbox; the cost of blanket-muted Jira (missed the one that mattered) |
| 0:30–2:00 | Core loop above (chat brief + why + follow-up) |
| 2:00–3:00 | Under the hood (30s): Teamwork Graph joins — you→team→projects→issues→links; deterministic rubric, zero black-box |
| 3:00–4:00 | MCP moment + Confluence brief surface; bonus sweep: agent + skill + MCP + Graph in one app |
| 4:00–5:00 | Impact close: hourly pain, every Jira user, non-technical teams suffer most; "your inbox, minus the noise" |

## Demo-data requirements (seed before filming)
- ≥40 notifications: mostly noise, with ≥3 High items that each fire *different* relational rules
  (assignment, blocking, team-project, co-authored doc) — proves the chain, not just "assigned to me."
- At least one Medium that becomes High via a follow-up event (e.g. comment by teammate) for the audit beat.
- A second user/team in the org so team-overlap rules visibly discriminate.

## Fallbacks
- If MCP/external-client step misbehaves on recording day: cut to Studio-agent call; don't burn the take.
- If a Graph call is slow: pre-warm on camera ("running your brief…") — judges forgive latency, not magic they can't trace.
