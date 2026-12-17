# O — ECHO v2: Pattern Detector (sharpened positioning) ★ CURRENT

**Status:** Positioning still current; build spec now [`../05-product/echo-mvp/full-scope/`](../05-product/echo-mvp/full-scope/README.md) (Full Scope, Zero Cuts — supersedes locked/).
**Form factor, in one word: Agent.** — a Forge Rovo agent app. Not a website, not a standalone DB:
Forge Storage is its internal memory layer; the agent + actions + MCP tools are the product.

## Why v2 exists — the "memory" word is occupied 🚨
A fresh competition sweep (Pass 8, names to re-verify) reported a crowded "memory" neighbourhood:

| Concept (as reported) | Entries | What they remember |
|---|---|---|
| Decision Memory — Precedent (×4 clones), Decision Memory (×2), Decisio | 7+ | **Text decisions** in comments |
| Release Memory — Once Bitten | 1 | What broke after past releases |
| Incident Resolution Memory — ContextHeal | 1 | Confirmed incident fixes → reusable rules |
| Sprint Retro Analysis — Sprint Autopsy | 1 | One-sprint AI retro report |
| Sprint Health (current sprint) | 5+ | This sprint's score (Coach/Doctor/Pulse/Sentinel…) |
| **Cross-Sprint Pattern Memory** | **0** | — |
| **Org-Wide Resolution Network** | **0** | — |

**Lesson:** judges hearing "team memory" will group ECHO with Precedent/Decisio/ContextHeal.
**Rule for all copy/demo: never lead with "memory." Lead with "pattern detection."**

## Repositioning

| Old (risky) | v2 (clear) |
|---|---|
| "Your team's memory" | "Your team's pattern detector" |
| Sounds like Precedent/Decisio | Sounds like nothing in the competition |
| Memory = stores information (passive) | Pattern = finds what you can't see (active: catches + routes) |

**Revised one-sentence pitch:**
> **ECHO detects recurring failure patterns across your sprints — the same blocker team, the same
> scope injector, the same bottleneck person — and routes you to the fix before the cycle repeats.**

**Key differentiator (one line):** *Every competitor looks at ONE sprint or ONE issue. ECHO looks
ACROSS sprints and ACROSS teams to find patterns no human would notice.*
Sub-differentiator: competitors remember **what people SAID** (decision text); ECHO remembers
**what actually HAPPENED** (structural actions: links, assignees, timestamps — zero NLP).

## vs. each neighbour (as reported — verify)
| Competitor | They do | ECHO v2 does differently |
|---|---|---|
| Precedent/Decisio (7+) | Remember decision text from comments | Structural signals only (links/assignees/durations); no text analysis |
| ContextHeal | Incident fix rules, issue-level | Systemic *team-level* patterns across sprints |
| Once Bitten | Release-failure scoring | Sprint cadence; cross-team relationships |
| Sprint Autopsy | AI retro report, ONE sprint | Compares ~6 sprints; finds what one report cannot |
| Sprint Coach/Doctor/Pulse | Current-sprint health score | Answers "is this the SAME problem as last sprint?" |

## The 3 killer features (ranked)
1. **🏆 Groundhog Day Detector** — proactive alert: *"4th time in 6 sprints Auth Squad blocked you"*
   with per-sprint history (issue→days→resolver), stale retro action, named resolver + manager,
   and cost (~13 blocked days). The 60-second demo moment; nobody has seen Jira do this.
2. **Org Resolver Network (REACH)** — new problem for your team → org memory routes you to who
   solved it for other teams (Dana Kim pattern). The Teamwork Graph moat: the *real* resolution
   network, not the org chart. Must work live (see Execution conditions).
3. **Sprint Forecast** — predicted completion from snapshot trend (85→72→61→58→64%), primary
   drags attributed (Team Nova 73% of unplanned @28%/sprint; Auth blocks avg 3.1d), actions listed.

## Honest scorecard (as argued in Pass 8)
Zero direct competition found* · universal Groundhog-Day pain · multi-sprint time-series +
Graph traversal is technically deep · theme-perfect ("context … ship with confidence") ·
2-minute demo · all 4 bonuses · 6-day buildable (shared data layer, deterministic).
\* Still an unverified absence — Day-1 searches in `../06-execution/03-verification-checklist.md`.

## Execution conditions (the three things that must be perfect)
1. **Lead the demo with the Groundhog Day Alert.** If judges don't feel it, nothing else matters.
2. **Never say "memory" in the pitch** — say "pattern detection" (stored data is still called memory internally).
3. **Org Resolver Network must answer live:** *"Who in my org solved this before?"* → real named answer.

## Remaining risks → mitigations
| Risk | Mitigation |
|---|---|
| Judges' orgs lack 6 sprints of data | "Seed demo data" that creates 6 snapshots (labelled synthetic; backfill real history when available) |
| Sprint Autopsy adjacency | Theirs = 1 sprint AI report; ECHO = 6-sprint structural comparison — obvious in 10s of demo |
| ContextHeal adjacency | Issue-level incident fixes vs ECHO's team-level systemic patterns — different altitude |
| "Memory" grouping with Precedent/Decisio | Positioning rule above; differentiate actions-vs-words explicitly |

Detail specs: Recall/Reach + structural signals + Forge Storage keys →
[`../05-product/echo-mvp/04-recall-reach-memory-layer.md`](../05-product/echo-mvp/04-recall-reach-memory-layer.md).
