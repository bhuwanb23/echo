# Full Scope §14–18 — Scheduler, Seeder+Demo, Manifest, Structure, Scopes

## §14 Scheduled trigger (daily scanner, handler `snapshotAndDetect`)
06:00 UTC daily → load `echo:config:*` (skip disabled) → per team: `teamActiveProjects` → scrum boards →
closed sprints ended <24h → skip if snapshot exists → `buildSnapshot` → set snapshot → update resolver
index → update issue index → `detectPatterns` → set `patterns:latest` + `patterns:history:{sprintId}` →
if patterns + `echoTrackingIssueKey`: post alert comment. (Manifest key `echo-daily-scanner`, `interval: hour` in §16 — reconcile interval at build; logic gates to closed-sprint detection either way.)

## §15 Demo seeder — full dataset
Teams: **Horizon Squad** (primary, all 8 patterns) · **Auth Squad** (chronic blocker) · **Team Falcon** (clean; REACH target).
Horizon Sprints **38–45**: completion 88→85→82→78→75→71→68→64% · Auth blocks 39(Dana 1.5d),41(2.1d),42(2.8d),44(3.1d),45(3.5d) =
**5/8** · Product injections 39,40,41,42,43,44 = **6/8** · PROJ-142 carry-over from 41 (4 consecutive, 56d) + PROJ-187 ·
late clustering 42 (65%),43 (70%),44 (72%) = 3/8 · Sprint-42 multi-block Auth+Payments+Platform ·
retro "Pre-align with Auth" (Sprint 43) violated 44+45.
Org index seed: Falcon→Ravi/Payments 3× avg 1.2d · Auth→Dana 5× avg 2.6d · Platform→Jamie 2× avg 0.8d.

**Demo script (~2:30):** ① Seed (10s) ② *"What patterns…?"* → all 8 ranked, lead with 🔁 CRITICAL ▲
(30s wow) ③ *"Who can help with Payments?"* → Ravi/Falcon (REACH moat) ④ retro follow-through (43→44,45)
⑤ forecast ~60%, health 28/100 ⑥ same via MCP in VS Code ⑦ open PROJ-142 → panel badge
⑧ project ECHO tab table. Label seeded data synthetic on screen.

## §16 Forge manifest — complete shape (verify syntax live; technical files may change)
App `ECHO` · modules: `rovo:agent` (12 actions, prompt `skills/echo/SKILL.md`) · `rovo:skill`
(`echo-pattern-detection`, 10 actions) · `rovo:action` ×12 (each: key/name/description/function handler +
JSON inputSchema; enum for patternType lists all 8) · `rovo:mcp` (5 actions) ·
`jira:issuePanel/projectPage/adminPage` (resolvers) · `scheduled` (daily scanner) ·
`function` ×16 handlers (`src/actions|ui|scheduled/*.handler`). `app.rovo.enabled: true`.
*Full YAML was in the source spec — reproduce from §9/§11 action tables + this shape at build time.*

## §17 Project structure
`manifest.yml, package.json, tsconfig.json` · `skills/echo/SKILL.md` ·
`src/actions/{snapshot,patterns,patternDetail,resolver,forecast,retroAction,retroPage,teamHealth,compareTeams,seedDemo,configure,clearData}.ts` ·
`src/engine/{snapshotBuilder,patternDetector,resolverIndex,healthScore,trendCalculator,forecastEngine}.ts` ·
`src/api/{jiraAgile,jiraRest,confluence,teamworkGraph,forgeStorage}.ts` ·
`src/ui/{issuePanel,projectPage,adminPage}.tsx` · `src/scheduled/scanner.ts` ·
`src/seed/{demoData,demoResolver}.ts` · `src/types/{snapshot,patterns,resolver,config,common}.ts` ·
`src/utils/{pagination,dateUtils,formatter,constants}.ts` · `static/images/{echo-logo,marketplace-banner}.png`

## §18 Scopes (justified — verify strings live)
`read:jira-work` (issues/links/changelogs) · `write:jira-work` (alert comments) · `read:graph:jira` ·
`read:graph:confluence` · `read:confluence-content.all` (retro pages) · `storage:app` ·
`read:board-scope/sprint/issue:jira-software`.
