# Locked Spec §10–12 — Scheduler, Demo Seeder, Scopes

## §10 Scheduled trigger
```yaml
scheduled:
  - key: echo-sprint-scanner
    interval: "weekly"        # or daily + sprint-boundary logic
    handler: snapshotAndDetect
```
`snapshotAndDetect`: list accessible boards → per board, sprint closed in last 24h? → snapshot →
detect → store → alert (agent proactive message if supported, else comment on designated ECHO issue).
**Fallback (locked):** if scheduling is limited/unreliable, agent prompts at sprint close:
*"Your sprint just closed. Want me to run ECHO?"* — still beats a dashboard.

## §11 Demo seeder — Day-1 priority (judges have no 6-sprint history)
`seedDemoData` creates fake team **"Horizon Squad"** (5 members), snapshots **Sprints 40–45**:
- Auth Squad blockers in 40, 41, 43, 45 · Product injections in 41, 42, 43, 44, 45
- Sprint 44 retro action *"Pre-align with Auth"* — violated in 45
- Velocity 85% → 82% → 78% → 71% → 64% · **Dana** resolver on Auth blocks in 4 sprints
- Pre-computed patterns (instant detection) + org resolver index (3 other teams' history)

**Demo flow:** ① Seed (10s) ② *"What patterns do you see for Horizon Squad?"* → all 5 patterns
with evidence = wow ③ *"Who can help with a Payments blocker?"* → Ravi (Team Falcon) = REACH
④ MCP query from VS Code = MCP prize. *(Label seeded data as demo/synthetic on screen.)*

## §12 Forge scopes (locked intent — verify exact strings Day 1)
```yaml
permissions:
  scopes:
    - read:jira-work
    - read:graph:jira
    - read:graph:confluence
    - storage:app
    - read:board-scope:jira-software
    - read:sprint:jira-software
    - read:issue:jira-software
```
Plus manifest essentials from `../../../02-platform/01-forge-modules.md`:
`app.rovo` metadata (skill+MCP present), exactly one `rovo:mcp`, SKILL.md name == folder (≤55 chars).
