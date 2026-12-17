# Locked Spec §13–18 — Judging, Non-Goals, Risks, Plan, Pitch

## §13 Judging alignment (20% each, as argued)
- **Implementation:** Storage cross-sprint memory + Graph org routing + scheduler + MCP + deterministic
  engine — deep platform use, not an LLM wrapper.
- **Design:** No dashboard; agent comes to you; pattern → evidence (count+sprints) → action path.
- **Impact:** Every Scrum team; tens of thousands of Jira instances; no industry restriction.
- **Innovation:** Claimed zero competitors in cross-sprint behavioral patterns + org resolver routing
  ("verified via live search Dec 17, 2026" — ⚠️ re-verify Day 1; see verification checklist).
- **Presentation:** Seeder works in 60s; 5 patterns <2 min; *"living the same sprint for 6 months."*

## §14 Bonus prizes
🤖 **Best Agent** — agent IS the product (6 actions, SKILL.md, proactive trigger) ·
🔌 **Best MCP** — `getPatterns/findResolver/getSprintForecast` from IDE ·
🕸️ **Best Teamwork Graph** — resolver routing impossible without `userTeams/userManager/teamUsers` ·
🛒 **Best Marketplace** — any sprint-using Jira instance; publish Day 6.

## §15 NOT building (explicit cuts)
❌ UI panels/dashboards/custom pages · ❌ NLP/sentiment/classification · ❌ Confluence parsing
(retro = manual `addRetroAction`) · ❌ Cypher (EAP) · ❌ realtime webhooks · ❌ charts ·
❌ settings page (auto team mapping) · ❌ Slack/Teams.

## §16 Risk register
| Risk | Likelihood | Mitigation |
|---|---|---|
| Scheduler unsupported/unreliable in Forge | Medium | On-demand prompt fallback (§10) |
| Agile API rate limits at snapshot | Low | Batch, paginate, cache |
| Graph queries miss team info for some users | Medium | Degrade: "unknown team", never crash |
| Value invisible without real data | **High** | **Seeder = Day-1 priority** |
| Forge Storage value limit (32KB noted) | Medium | Split snapshots across keys; verify live |
| Engine slow (6 sprints × issues) | Low | Pre-aggregate; engine compares summaries |
| Privacy/org-data concerns | Medium | Runs as invoking user (Forge default) |

## §17 Six-day plan (locked version — supersedes earlier Echo plans)
| Day | Focus | Deliverable | Cut if behind |
|---|---|---|---|
| 1 | Foundation + **Seeder** | Scaffold, manifest+scopes, storage schema, `seedDemoData` working | — |
| 2 | Snapshot engine | `snapshotSprint` (Agile API → snapshot → Storage) | — |
| 3 | Pattern engine | `getPatterns`: 6 snapshots × 5 rules + evidence | Cut patterns 4+5 → ship 3 |
| 4 | Resolver network | `findResolver` (org index) + `getSprintForecast` | Cut forecast, keep resolver |
| 5 | Agent + MCP | Agent def, SKILL.md, prompt tuning, MCP (3 actions), scheduler | Cut MCP if critical bugs |
| 6 | Ship | Demo video <5 min, Marketplace listing, Devpost, README, install link | — |

## §18 Pitch (30 seconds — use verbatim-ish in video/submission)
> "Your team has been living the same sprint for six months. The same team blocks you. The same PM
> injects scope. The same person unblocks everything. Your retro said 'fix it' — nobody did.
> ECHO detects these patterns automatically. It reads structural signals across your last six
> sprints — no NLP, no AI classification, just links, dates, assignees, and teams. When it finds a
> loop, it alerts you and routes you to the person who can break it. New problem your team hasn't
> seen? ECHO searches the org's resolution history and finds who solved it before. It's a Rovo
> agent. It comes to you. It uses Teamwork Graph to map your org. It works from your IDE via MCP.
> And it's on the Marketplace today."
