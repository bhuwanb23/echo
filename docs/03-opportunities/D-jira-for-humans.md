# D — Jira for Humans

**Status:** Parked (real pain, larger build; possible Business Teams play).

## Pitch
A Rovo agent + simplified role-aware view letting non-technical teams use Jira in plain English:
*"Show me all marketing tasks due this week"* (no JQL), *"What's blocking the product launch?"*
(Graph-traversed dependencies), *"Create a task for Sarah to review the press release by Friday."*
No sprints/story points — tasks, deadlines, people, status.

## Why it's credible
- #1 reason non-engineering teams abandon Jira for monday.com/Asana today.
- Business Teams category (marketing, sales, HR, finance, legal) — huge, under-served market.
- Keeps users inside the Atlassian ecosystem instead of exporting them to competitors.

## Why parked
- Write actions (create/assign) + permission-aware role views broaden scope and security review surface.
- NL→query translation is exactly the unreliable layer the final recommendation engineered out;
  a deterministic subset ("due this week by team") is buildable, full NL is not in 6 days.
- Overlaps Signal's audience insight (non-technical users suffer most) — Signal serves them
  with a smaller, deterministic wedge.

## Salvageable parts
Natural-language *question* surface over Signal/Tempo answers in chat ("what's blocking us?")
without JQL — read-only, deterministic underneath.
