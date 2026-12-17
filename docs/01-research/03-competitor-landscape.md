# 03 — Competitor Landscape (Codegeist 2026)

> ⚠️ **Confidence note:** The first platform pass quoted 6 competitor teams secondhand; a later pass
> could not independently fetch the Devpost gallery and flagged that list as *plausible but unverified*.
> A final sweep then reported 8+ public GitHub repos. **Verify yourself in ~2 minutes** before acting:
> open the Codegeist 2026 Devpost gallery and search "blast", "radius", "signal", "notification".
> See `../06-execution/03-verification-checklist.md`. Directionally, saturation is near-certain either way.

## 🔴 Saturated: "Blast Radius" / pre-ship risk (REJECTED — see Opportunity F)

Representative repos reported across passes (treat names as leads, verify on GitHub/Devpost):

| Repo / team (as reported) | Angle |
|---|---|
| W1nnnd/blast-radius | Teamwork Graph release-risk verdicts, evidence, checklists, suggested reviewers |
| venkatarohithpesala/blast-radius | Breaking API changes in Bitbucket PRs → migration tasks in Jira |
| waw666waw666/blastradius-for-jira | Permission-aware map: linked issues, decision pages, PRs, incidents, people; deterministic rules |
| zuzzzuz/blastradius | Specialized Industries + all 4 bonus prizes; `rovo:agent` + `rovo:mcp` + Graph connector |
| vanshwadhwa24/blast-radius | Issue → linked issues, past incidents, Confluence decisions/runbooks, usual owners |
| monudevdil0301-ux (BlastRadius) | "Architectural impact sentry" on Forge; risk scores, cascading shockwaves |
| Khanhtnq (BlastRadius Sentinel) | Deterministic scores from PR diffs; Cypher traversal of downstream microservices |
| Vaishnavishrivastav (BlastRadius) | "Release & Decision Confidence Gate"; Ship Confidence Score 0–100 |
| palashpawar (Blast Radius) | Linked services, incidents, concurrent changes; risk 0–100 |
| shaikhabdul2015-max (AegisGate) | Cascading dependencies, blast %, MTTR, executable canary/rollback runbooks |
| cocvn157 (ChaosGuard / ReleaseGate) | GameDay blast radius + error-budget gate; canary/Latency/SLO scoring |
| Weoxx62 (TraceGate) | BFS transitive blast radius + FMEA scoring |

Plus a **shipping Marketplace app**, "Group Blast Radius" (Lintelworks) — shows every place a Jira
group is referenced (permission schemes, roles, notification schemes, security levels, filters).

**Verdict:** ≥8 distinct teams on GitHub alone, likely more on Devpost. This is the single most
literal reading of "build with context" over a product literally called the Teamwork Graph —
of course thousands of entrants landed there. **Innovation (20%) would score near zero.**

## 🟠 Noticeably template-shaped submissions (judge-recognition risk)

Several repos (AegisGate, ChaosGuard, TraceGate, ReleaseGate, …) share suspiciously similar scaffolding:
SHA-256 "cryptographic seal" + deterministic policy engine + Rovo agent + MCP + Graph connector +
all four bonus prizes. This looks like output of a common AI-generated template.
**Anything that *looks* like that template risks Innovation/Implementation penalties.**
Design language, naming, and demo should read as human and product-specific.

## 🟡 Moderately occupied

- **Stale docs / Knowledge Decay** — the obvious Confluence pain; multiple teams plausibly here.
- **Handoff Brief** — at least one Codegeist 2026 entry reported, using `atlassianUserAssignedJiraWorkItems`,
  `jiraWorkItemComments`, `atlassianUserContent`, `confluencePageContributors`. Differentiable via
  trigger (auto on team-change) + traversal richness, but not empty. → Opportunity K.
- **Goal/OKR health scoring** (Drift's first framing) — empty *within Codegeist* per sweep, but a
  mature SaaS category outside Atlassian (Gtmhub, Lattice, Perdoo, Asana Goals). Judges may not
  register it as novel even if no entrant built it. → Opportunity G.

## 🟢 Reported white space (final sweep)

- **Notification triage** (Signal) — no competitor found in the searched landscape.
- **Unexpected-work / sprint-drift detection** (Tempo) — in-flight scope monitoring; distinct from
  pre-release risk and from OKR dashboards.
- **Cross-team dependency negotiation** (Compass) — inter-team blockers aged & surfaced proactively.
- **Goal-drift *alerting*** (Signal-reframed / Drift v2) — intervene ("tell X now") instead of reporting.

> Absence of evidence ≠ evidence of absence. Re-run the Devpost/GitHub searches at build time
> and log results in `../appendix/source-notes.md`.

---

## Addendum (Pass 5) — CLARITY's neighbours: the unified-intelligence crowd

A later live search reported that the *unified* concept (one agent, notification+sprint+dependency
lenses — proposed as "CLARITY") is itself occupied. Treat names as unverified leads (see confidence note):

| App (as reported) | Overlap with CLARITY |
|---|---|
| **Atlassian Telemetry** ⭐ most dangerous | Sprint risk radar + standup digest + knowledge constellation; one UI/agent/MCP — near-identical pitch |
| TriageMate | Issue triage w/ Teamwork Graph → Signal lens |
| TriagePilot | Backlog triage, urgency scoring, duplicates → Signal lens |
| Sprint Coach | Sprint health; blocked/stale/scope-after-lock → Tempo lens |
| Sprint Doctor | Sprint health-check: stuck/stale/slipping → Tempo lens |
| Sprint Sentinel | Pre-prod sprint-failure catching; Forge+Rovo MCP → Tempo+Compass |

**Gap identified across all of them:** single-sprint only; no *why* (recurrence), no cross-sprint
view, no person/team attribution of recurring drag, no corrective action beyond diagnosis.
That gap is the ECHO wedge — [`../03-opportunities/N-echo-team-memory.md`](../03-opportunities/N-echo-team-memory.md).
Full record: [`../03-opportunities/L-clarity-unified-REJECTED.md`](../03-opportunities/L-clarity-unified-REJECTED.md).

---

## Addendum 2 (Pass 8) — The "memory" crowd (why ECHO v2 avoids the word)

Reported Codegeist 2026 entries (re-verify names/claims before citing):

| Concept | Entries | Remembers | ECHO-v2 difference |
|---|---|---|---|
| Decision Memory: Precedent (×4), Decision Memory (×2), Decisio | 7+ | **Text** decisions in comments | Structural actions only; zero NLP |
| Release Memory: Once Bitten | 1 | Past release breakage | Sprint cadence + cross-team graph |
| Incident Resolution Memory: ContextHeal | 1 | Issue-level fix rules | Team-level systemic patterns |
| Sprint Retro Analysis: Sprint Autopsy | 1 | One-sprint AI retro report | ~6-sprint comparison |
| **Cross-sprint behavioral patterns / Org resolver network** | **0 found** | — | ← ECHO v2's wedge |

Detail + pitch rules: [`../03-opportunities/O-echo-v2-pattern-detector.md`](../03-opportunities/O-echo-v2-pattern-detector.md).
