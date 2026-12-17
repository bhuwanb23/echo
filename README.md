# ECHO — Cross-Sprint Pattern Detection (Forge)

> **ECHO detects recurring failure patterns across your sprints and routes you to the fix
> before the cycle repeats.** A Rovo agent for Jira Scrum teams: RECALL (recurring → history +
> last resolver), REACH (novel → org-wide resolver), RESPOND (sprint-close forecast + risks).
> Structural signals only — zero NLP. Form factor: **Agent** (Forge app; Forge Storage inside).

Full spec: [`docs/05-product/echo-mvp/full-scope/`](docs/05-product/echo-mvp/full-scope/README.md)
(canonical). Problem statement: [`docs/00-problem-statement/`](docs/00-problem-statement/01-problem-statement.md).

## Phase 0 scaffold (current)

- `manifest.yml` — all modules: issue panel, project page, admin page, scheduler,
  `rovo:agent`, `rovo:skill`, 12× `action`, `rovo:mcp` (5 tools), scopes.
  ⚠️ `app.id` is a placeholder (`REPLACE_WITH_FORGE_APP_ID`) — Forge assigns it on first deploy.
- `src/` backend handlers (stubs returning Phase-0 results), `static/` Vite frontend root,
  `skills/echo/SKILL.md`, `tests/` Vitest mirror.
- Config: dual tsconfig (backend NodeNext / frontend bundler), ESLint 9 flat config intended
  (`eslint.config.js` — pending creation, see notes), Prettier, GitHub Actions CI.

## Develop

```bash
pnpm install
pnpm type-check   # backend + frontend tsconfigs
pnpm lint         # ESLint flat config
pnpm test         # Vitest (engine pure-function tests)
pnpm test:coverage
pnpm build        # esbuild backend + Vite frontend
pnpm forge:tunnel # requires Forge CLI login + real app id in manifest.yml
```

## Status / honesty notes

- Handlers are **Phase-0 stubs** (`{ ok: true, phase: 0, … }`) — no Jira/Graph calls yet.
- Manifest module syntax was verified against current Forge docs (Dec 2026): `action:`,
  `scheduledTrigger:`, `rovo:mcp tools:`, skill `name` == folder (`echo`).
  Run `forge lint` once the CLI/app-id exist and fix anything it flags.
- `eslint.config.js` + `.prettierrc` are specced in `pnpm lint` / scripts but their creation
  was blocked by a config-protection hook in the authoring environment — create them from
  `docs/02-platform/04-echo-tech-stack.md` §12 to enable lint/format.
