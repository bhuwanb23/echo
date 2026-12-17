# G — Drift: Goal-to-Work Alignment Radar

**Status:** Evolved. The engine survived; the framing was replaced. Successor: alerting version → folded into Signal's thesis. See H.

## The pain
Quarterly Goals/OKRs are set; teams link epics nominally. Within ~3 weeks work drifts —
effort flows to issues tied to no goal, goals sit with no active work — unnoticed until the
quarterly review, when a large share of goals are off-track with no explanation.
(Strategy-execution failure rates of ~40–70% were cited in the sweep.)

## Original design ("measure")
Rovo agent walks `Goals → linked Epics → child Issues → assignees → status/activity` (curated queries)
and computes a **Goal Health score**: % linked work in progress vs stale; % sprint work mapping to
no goal (orphaned effort); nominal owners with zero recent activity; blocked/overdue issues under a goal.
Delivers a Weekly Alignment Brief; chat Q&A ("How is Goal X tracking?"); `rovo:mcp` tools for PMs in
Cursor/Claude; packaged as `rovo:skill` (`goal-alignment-audit`).

## Strengths (still true)
- Multi-hop traversal is a *legitimately non-trivial* curated-query chain; fully deterministic scoring.
- Different persona (VP/Director/PM) → **Apps for Business Teams**, less contested.
- Mirrors Atlassian's own demo question ("How is our work actually tracking to business goals?").

## Honest pushback (why it didn't survive as-is)
- **Mature category outside Atlassian:** Gtmhub, Lattice, Perdoo, Asana Goals all do goal-health.
  "Innovation" is scored on concept novelty, not just novelty-among-Codegeist-entries — a judge who's
  seen an OKR dashboard may score it low.
- **Passive artefact:** a health score is something people stop checking after week two
  (violates winner rule #2).

## The reframing that produced Signal
Same engine, different job: **measure → alert-and-route.** *"Goal X can no longer be hit this quarter —
the two issues it depended on were just deprioritised; here's who made that call and who else
relies on this goal."* Intervention beats report. The final pass kept this principle and pointed it
at a hotter, hourly pain (notification noise) instead of quarterly goal reviews. → [`H-signal-notification-triage.md`](H-signal-notification-triage.md)

## If revived
Build the alerting version only: goal-becomes-unreachable detector with named deciders + dependents,
posted to the goal owner/manager. No dashboard, no score page.
