# H — Signal: Intelligent Notification Triage Agent (superseded by ECHO)

> ⚠️ **Supersession note (Passes 5–6):** Signal as a standalone build was superseded first by the
> CLARITY unification attempt (rejected — occupied landscape) and then by **ECHO (N)**, where
> notification triage survives as a Respond-lens scored against cross-sprint memory.
> Keep this file as the lens spec; build ECHO instead.

**Status:** Superseded by ECHO (N). Was: recommended build (Pass-4 conclusion).

## The pain
Jira's notification system is universally disliked: every field change/comment/transition fires an
email/bell; signal-to-noise is so low people disable notifications entirely — then miss the one that
mattered. Community evidence: Jason Sachs ("unwieldy… low signal-to-noise ratio"); recurring review
complaints about complexity/slowness ("fighting the tool instead of working with it").
This is minute-by-minute pain for *every* Jira user — unlike quarterly pains, judges have lived it today.

## What it does
1. On schedule/on-demand, fetch the user's recent Jira activity/notifications via explicit actions.
2. For each item, resolve relationships with curated Teamwork Graph queries:
   assigned-to-me / owned-by-my-team (`atlassianUserAssignedJiraWorkItems`, `teamworkGraph_teamUsers`),
   contributor overlap (`confluencePageContributors`, `atlassianUserContent`),
   teammate activity (`jiraWorkItemComments`), blocking relationships (Jira REST links).
3. **Deterministic scoring** — High / Medium / Low / Noise — every point traceable to a named rule
   with a one-line explanation ("HIGH: blocks PROJ-123, which is assigned to you").
4. Deliver a **Daily Signal Brief** (Confluence page / Jira panel / Rovo chat): only what matters today, with reasons.
5. Chat: *"What should I actually pay attention to today?"* MCP: same question from Cursor/Claude Desktop.

## Why it wins (rubric summary — full case in `../04-decision/01-strategy-and-recommendation.md`)

| Criterion | Case |
|---|---|
| Innovation | No notification-triage competitor found; owns the *notification layer*, not the crowded work/risk layers |
| Implementation | Deterministic rubric over curated queries — no NLP to fail live; `rovo:agent`+`skill`+`mcp` |
| Design | Brief comes to you; one clean surface; matches every past winner's pattern |
| Impact | Most universal pain in the ecosystem (all Jira users); worse for non-technical users |
| Presentation | 60–90s loop: *"47 notifications → 3 matter. Here's why."* |

## Bonus prizes (all 4, honestly earned)
Best Agents (`rovo:agent`+actions+`rovo:skill`) · Best Atlassian MCP (`rovo:mcp` attention queries) ·
Best Teamwork Graph (user→team→work relations *are* the scoring engine) · Best Marketplace (narrow = listable).

## Category
Apps for Software Teams (default); reframable to Business Teams if Software looks crowded at submission.

## The honest risk ⚠️
The rubric must be *genuinely* non-trivial. "Assigned to me = high, else low" will be seen through instantly.
Defensibility comes from the chain: **you → your team → your team's projects → issues in them →
cross-links to this notification's issue → who acted**. Budget real design time for the rubric
(see `../05-product/signal-mvp/01-scoring-algorithm.md`).

## MVP scope (one line)
Fetch → resolve graph relations → score with explanations → render Daily Signal Brief → chat + MCP query.
Everything else is cut-list material (`../06-execution/02-workstreams-and-cut-list.md`).
