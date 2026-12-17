# ECHO MVP — Pattern Engine (RECOGNIZE + RESPOND actions)

> ⚠️ **Superseded in detail by [`locked/01-problem-and-patterns.md`](locked/01-problem-and-patterns.md) §4** — notably Pattern 3's locked rule (pattern in N **and** N−1 **and** retro stored) and RESPOND = sprint-boundary forecast alert.

> Fully deterministic structural matching over stored snapshots. **No NLP, no classification.**
> Each pattern: rule → evidence string (sprint IDs/counts) → corrective action → escalation path.
> Ship 3 patterns if behind; the other 2 are Day-3 stretch (see build plan).

## The 5 patterns

### 1. Recurring External Blocker
- **Rule:** same `blockerTeam` appears in ≥3 of last 6 snapshots (or current sprint matches a team with ≥3 prior).
- **Evidence:** "Auth Squad blocked you in Sprint 44, 45, 46, 47 — avg 3.2 days."
- **Action:** escalate to that team's manager via `teamworkGraph_userManager` (named).

### 2. Chronic Scope Injection
- **Rule:** same `addedByTeam` injected mid-sprint work in ≥3 of last 6 sprints.
- **Evidence:** "Team Nova added tickets in 43, 45, 46, 47 — avg 2.3/sprint ≈ 8 pts. Source: Sarah Chen (PM)."
- **Action:** pre-sprint intake agreement with the named source/team.

### 3. Retro Action Not Followed Through
- **Rule:** a `retroAction` from sprint N whose target pattern (e.g. same blockerTeam) recurs in N+1…N+k.
- **Evidence:** "'Set up weekly sync with Auth Squad' — Sprint 44. Auth still blocking in 45, 46, 47."
- **Action:** re-surface commitment + owner + age. (*This pattern is the emotional demo core.*)

### 4. Velocity Decay
- **Rule:** `velocityActual/velocityPlanned` declining ≥3 consecutive snapshots (e.g. 85%→72%→61%→58%).
- **Evidence:** completion-rate series + avg unplanned % as primary correlate.
- **Action:** name the dominant recurring cause from Patterns 1–2 rather than generic advice.

### 5. Same-Person Bottleneck
- **Rule:** same individual is `resolvedBy` for cross-team blocks in ≥3 snapshots.
- **Evidence:** "Raj resolved auth blocks in 44, 45, 46, 47 — single point of failure."
- **Action:** contact Raj directly (named); escalate to his manager if unresponsive >1 day.

## Mid-sprint recognition (the alert path)
On a new blocker/injection event: match its team/source against Patterns 1–2 history **before** answering.
Alert template: what happened → *"This is a known pattern"* (sprint list) → last occurrence +
resolver → 3-step action (contact resolver → escalate to manager → retro commitment status) →
closer line (*"Don't let this be Sprint 5 of the same cycle."*).

## Judge-proofing (apply to every pattern)
- Every claim carries sprint IDs + counts; *"Memory confidence: based on N stored snapshots."*
- Follow-up *"Why did you flag this?"* must return the exact rule + matched snapshots (audit trail).
- If data is thin (<3 snapshots), say so and degrade gracefully — never extrapolate a "pattern" from 1 sprint.
- All attribution via user-context curated queries; never surface a person/item the user can't see.
