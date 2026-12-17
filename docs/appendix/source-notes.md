# Appendix — Source Notes & Provenance

## What this folder is
A structured summary of a multi-agent research conversation for a Codegeist 2026 hackathon build
(theme: *build with context, ship with confidence*; stack: Forge + Rovo + Teamwork Graph).
Four passes, in order:

1. **Empathize-stage sweep** — problem landscape, costs, prior winners → Opportunities A–E, ContextPilot hybrid.
2. **Technical sweep** — Teamwork Graph/Forge module inventory → "BlastRadius is saturated" warning, Drift (G).
3. **Pressure-test pass** — challenged unverified competitor claims; reframed Drift from dashboard → alerting ("Signal" v1 name).
4. **Ground-truth sweep** — 8+ blast-radius repos, curated-vs-Cypher constraint, Rovo agent limits → Signal notification triage (H), Tempo (I), Compass (J).

## Confidence levels (be honest in submission copy)
| Claim type | Confidence | Notes |
|---|---|---|
| Curated queries usable / Cypher EAP-gated; ≤25 rows; no implicit agent knowledge; one `rovo:mcp` | Medium-high | Reported consistently across passes w/ doc dates; re-confirm live (Checklist Day 1) |
| Blast-radius saturation (many teams) | High (directional) | 8+ GitHub repos reported in final pass; exact names unverified |
| Signal/Tempo/Compass white space | Medium | Absence in searched sources ≠ absence everywhere; Devpost check outstanding |
| Cost/pain statistics | Medium | Secondary-reported; primary-verify before external use |
| Previous winners list | Medium | Sweep-reported; verify titles/years |
| Judging weights (20% × 5 criteria) | Medium | As cited in passes; confirm against official rules |

## Verification log (fill during Day 1)
| Date | Check | Result | Notes |
|---|---|---|---|
| _pending_ | Devpost gallery searches (blast/signal/…) | | |
| _pending_ | Curated-query live test (3+ queries) | | |
| _pending_ | Notification/activity fetch spike | | Signal go/no-go |
| _pending_ | Primary-source check of cost figures | | |

## Naming note
"Signal" named both the Drift-alerting reframe (Pass 3) and the notification-triage build (Pass 4).
These docs use **Signal = notification triage** (final meaning); the shared principle
(*alert-and-route over measure-and-report*) is recorded in Opportunity G.
