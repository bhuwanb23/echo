# E — Incident Memory

**Status:** Parked (strongest of the Pass-1 five; credible fallback).

## Pitch
When a JSM incident is created, a Rovo agent searches the graph for past incidents on the same
service/component, related postmortems/runbooks, recent Bitbucket deploys that might be causal,
and who resolved similar incidents before (expertise routing). Suggests immediate actions;
after resolution, auto-drafts a postmortem linking incident → root cause.

## Why it's credible
- Postmortems sit unread in Confluence; same incidents recur. Cost lands at the worst moment.
- Strong Graph story (incidents → deploys → docs → people); Runbook Rabbit (2024 winner)
  proves the space resonates with judges.
- Category: Software Teams or Specialized Industries (SRE/DevOps).

## Why parked
- Needs incident/deploy/doc joins beyond the minimal curated set; recent-deploy causality is suggestive, not deterministic.
- Demo requires a believable incident scenario in a test org — setup-heavy.
- Signal covers the same "surface the right context at the right moment" thesis with a 10× simpler data path.

## If revived
Trigger on JSM incident create; surface (past incidents + runbooks + usual resolvers) as an incident
comment. Skip deploy-causality claims and auto-postmortem drafting for MVP.
