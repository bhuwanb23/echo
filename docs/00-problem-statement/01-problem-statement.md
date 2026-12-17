# Problem Statement — Defined Before Ideation

> **Why this exists:** Per the team's direction — *"define the PS and based on [that] only we can
> move to [a] proper and precise idea, define it and then let us move to ideate."*
> Everything in `03-opportunities/` must trace back to this statement. If an idea doesn't solve
> *this* problem, it's out — however clever it is.

---

## The Problem Statement (one sentence)

> **Software teams using Jira have no persistent team memory — so every sprint starts from zero,
> the same failures repeat, the same noise overwhelms, the same context must be rebuilt, and
> retrospective insights are written down and forgotten.**

## Root cause (the unifying insight)

**Jira is stateless. There is no team-memory layer.**

Seven symptoms, one disease:

| # | Symptom | Precise form |
|---|---|---|
| P1 | Notification noise | Jira has no memory of what matters to *you* |
| P2 | Context switching | Jira has no memory of your *current focus* |
| P3 | Unplanned work kills sprints | Jira has no memory of what was *planned* |
| P4 | Cross-team blocks sit silent | Jira has no memory of which blocks *recur* |
| P5 | Knowledge trapped in heads | Jira has no memory of *who dealt with what* |
| P6 | Retro insights forgotten | Jira has no memory of what you *decided* |
| P7 | No cross-sprint patterns | Jira has no memory *across time. Period.* |

## Who feels it (primary persona)

An engineering team (e.g. "Checkout Squad") running Scrum in Jira for months/quarters —
tech lead, PM, and engineers collectively. They have *lived* repeating retro action items:
*"Improve communication with Auth Squad,"* written three sprints ago, still true today.
(Detail: [`../05-product/01-personas.md`](../05-product/01-personas.md))

## Current workaround (and why it fails)

- Humans *are* the memory layer: seniors remember, standups/@mentions re-surface, retro docs
  are written — then nobody re-reads them at sprint start.
- Dashboards/tools show *this* sprint's state; nothing compares across sprints, attributes
  recurrence to a team/person, or checks whether a commitment was ever acted on.
- Result: diagnosis without memory — the same fix is "discovered" every 2–4 weeks.

## Cost of the problem

- Rebuilt context + notification triage by hand, every day (context-switching ≈ $47–50K/dev/yr
  as reported in [`../01-research/01-problem-landscape.md`](../01-research/01-problem-landscape.md)).
- Blocked days per recurring cross-team dependency, per sprint, compounding across sprints.
- Retro effort with zero follow-through = process theatre; velocity decay blamed on the team
  when the cause is a recurring external pattern.

## Why now (enabling conditions)

1. **Teamwork Graph** (curated queries) finally exposes user→team→work→manager relationships
   — the attribution layer a memory needs. See [`../02-platform/02-teamwork-graph-api.md`](../02-platform/02-teamwork-graph-api.md).
2. **Forge Storage** gives a persisted, per-installation memory without external infra.
3. **Rovo agents + MCP** let memory be *asked* — in chat, in a brief, and from an IDE —
   instead of visited on a dashboard nobody opens (winner rule #1 in
   [`../01-research/02-previous-winners.md`](../01-research/02-previous-winners.md)).

## Constraints any solution must respect

- Buildable in ~6 days by a small team → deterministic engine, no flaky NLP/classification.
- Curated Teamwork Graph queries only (≤25 rows/page, user-context) — no EAP/Cypher dependency.
- Judge-proof on a *test* org: must work with seeded/demo history, not only production data.
- In-product delivery (brief/alert/chat), not a standalone dashboard.

## Explicit non-goals

- Not another sprint-health dashboard or score page (occupied — see CLARITY, Opportunity L).
- Not a generic BI/analytics tool; not a replacement for Jira notifications/project management.
- Not an OKR/goal-tracking product (mature external category — see Drift, Opportunity G).

## Success criteria (how we'll know the idea solves *this* PS)

1. Given ≥3–6 prior sprints of history, the product names a *recurring* pattern with sprint-count evidence.
2. It attributes the pattern (team and/or person) via Teamwork Graph relationships.
3. It surfaces a *specific corrective action + escalation path* — not just a score.
4. It does all three proactively at the moment the pattern reappears (or at sprint start).
5. A judge who has lived Groundhog-Day sprints recognises the pain in <90 seconds of demo.

→ The idea that satisfies all five: **ECHO** — [`../03-opportunities/N-echo-team-memory.md`](../03-opportunities/N-echo-team-memory.md).
