# ECHO — Demo Script (4 minutes)

> ⚠️ **Superseded by the locked seeder-led flow** in [`locked/05-trigger-seeder-scopes.md`](locked/05-trigger-seeder-scopes.md) §11 (Seed → patterns → Payments/ReACH → MCP). The Groundhog-Day narrative here remains the story spine.

> Arc: *show the repeated retro action → show ECHO catching its recurrence.*
> Assumes seeded/backfilled history for "Checkout Squad" (≥4 sprints). See snapshot risks in `01-snapshot-schema.md`.

| Time | Judges see | They feel |
|---|---|---|
| 0:00 | Meet the Checkout Squad — 3 months of sprints, same problems every time. Open their last retro… | Recognition: *every team is this team* |
| 0:30 | Retro page: **"Improve communication with Auth Squad"** — written 3 sprints ago | Pain: they've written this exact action item |
| 1:00 | Sprint 48 starts. One chat message: *"What should I watch out for this sprint?"* → **Sprint Memory Brief** | Surprise: Jira has never done this |
| 1:30 | Walk the brief: 🔴 Auth recurring-blocker pattern (4 of 6 sprints, resolver Raj, stale retro action → escalate to Priya) · 🟡 Team Nova scope injections (source named) · 🟢 one positive trend (bug-fix 3.1d→1.4d) | Understanding: intelligence, not a dashboard |
| 2:15 | **Day 3:** AUTH-301 now blocks SHOP-205 (yours) → **ECHO Alert** fires: full history, Sprint-47 precedent, Raj resolved it, 3-step action. Closer: *"Don't let this be Sprint 5 of the same cycle."* | **The wow moment** |
| 3:00 | Same question from **Cursor via MCP** (`echo:getPatterns`) — zero context switch | Bonus (MCP) justified live |
| 3:30 | Teamwork Graph traversal on screen: you → team → cross-team blocker → `userManager` escalation path | Technical depth visible |
| 4:00 | Close: *"ECHO gives your team the one thing Jira never had: memory."* | Clean, memorable sign-off |

## Pre-flight checklist
- [ ] ≥4 snapshots stored (real backfill or honestly-seeded test org); memory-confidence line matches reality.
- [ ] Retro action from Sprint N−3 visible in a Confluence retro page (Scene 0:30 is a prop — prepare it).
- [ ] AUTH-301/SHOP-205 blocker creatable live on cue for the 2:15 alert (or pre-staged, triggered on camera).
- [ ] MCP query tested from Cursor/Claude on the recording machine; fallback = Studio agent call.
- [ ] *"Why?"* follow-up rehearsed: rule + sprint evidence for whichever pattern the judges probe.
