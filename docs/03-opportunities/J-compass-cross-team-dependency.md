# J — Compass: Cross-Team Dependency Negotiation (Runner-up 2)

**Status:** Runner-up.

## The pain
Team A blocked by Team B: the dependency is a Jira link nobody monitors. The blocker sits silently
until standup — inter-team handoff protocol = hope and prayer. Classic dropped-ball cause in multi-team orgs.

## What it does (deterministic)
1. Find blocking links where blocker assignee's team ≠ blocked assignee's team
   (`teamworkGraph_teamUsers` + Jira link traversal).
2. Age cross-team blocks; when age > N days, proactively surface to **both** teams:
   *"PROJ-99 (Alpha) blocked by PROJ-88 (Beta, Maria) — 5 days old. Maria's other work: […]. Beta manager: […]."*
3. Chat: *"What's blocking my team from outside?"* Heat-map view of congested team→team paths.

## Why it's distinct
Inter-team *negotiation*, not intra-team management or pre-release risk. Uses the graph for its
intended purpose — team boundaries and cross-team relationships.

## Trade-offs vs Signal
- Needs a believable multi-team blocked scenario in the test org for demo (Signal needs only a noisy inbox).
- Value spikes only in orgs with many cross-team dependencies; Signal's pain is universal.
- Shares the deterministic/curated/brief DNA — a Signal→Compass pivot mid-build is cheaper than it sounds.
