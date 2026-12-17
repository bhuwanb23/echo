# K — Handoff: Cross-Team Context Transfer

**Status:** Parked (some competition reported; salvageable trigger idea).

## The pain
Work crossing teams (dev→QA, platform→product, design→eng) forces the receiver to reconstruct context:
what was decided, what failed, who knows the history. Hours lost, balls dropped.

## Pitch
When an issue's assignee changes to someone on another team, the Rovo agent auto-generates a
**Handoff Brief** as an issue comment: decision history (linked Confluence ADRs), related PRs,
contributors, blockers, linked conversations.

## Competitive note
At least one Codegeist 2026 entry literally named "Handoff Brief" was reported on GitHub,
using `atlassianUserAssignedJiraWorkItems`, `jiraWorkItemComments`, `atlassianUserContent`,
`confluencePageContributors`. Space is *less* crowded than blast radius but not empty.

## Differentiation if revived
- Trigger mechanism: automatic on team-change event (not manual request).
- Richness: include rejected approaches + linked conversations, not just links.
- Delivery as comment at the moment of transfer, zero new surface to learn.

## Why parked
Signal's trigger (daily noise) fires for everyone, every day; Handoff fires only at transfer moments,
and a near-identical competitor already exists. Keep as feature idea inside Compass (J).
