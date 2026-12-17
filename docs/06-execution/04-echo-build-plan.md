# ECHO — 6-Day Build Plan (current plan; supersedes `01-6-day-build-plan.md` Signal plan)

| Day | Deliverable | If behind, cut |
|---|---|---|
| **1** | Forge scaffold, `manifest.yml`, Forge Storage schema, all 6 curated-query actions wired; **history-availability spike** (can closed sprints be backfilled via REST?) | Nothing — foundation. If backfill impossible → seeded test-org history becomes Day-1 parallel task |
| **2** | **REMEMBER**: snapshot generator (sprint data + Graph context → Forge Storage); retro-action capture (structured, no NLP) | Simplify snapshot schema (drop velocity fields first) |
| **3** | **RECOGNIZE**: pattern engine — Patterns 1–3 minimum (External Blocker, Scope Injection, Retro Follow-through) | Ship 3 of 5 patterns; Patterns 4–5 stretch |
| **4** | **RESPOND**: Rovo agent + `SKILL.md` (`echo-sprint-memory`) + Sprint Memory Brief + mid-sprint alert formatting | Cut Confluence auto-post → chat-only brief |
| **5** | MCP exposure (`echo:getSprintMemory/getPatterns/getEscalationPath`) + demo video + Marketplace listing draft | Cut MCP only if critical bugs remain |
| **6** | Polish, test on seeded/backfilled data, submit Marketplace listing, final demo recording, Devpost submission | Ship what works — no new features |

## Gates
- **End Day 1:** snapshots for ≥3 historical sprints exist (backfilled or seeded). No gate pass → demo story must be re-scoped before building Respond.
- **End Day 3:** a query like *"which team blocked us most last 6 sprints?"* answers with sprint-count evidence.
- **End Day 5:** 4-minute demo (`../05-product/echo-mvp/03-demo-script.md`) rehearsed end-to-end on the recording machine.
