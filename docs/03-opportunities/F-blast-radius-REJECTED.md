# F — Blast Radius / Ripple ❌ REJECTED

**Status:** Do not build. Kept in docs so the idea stops resurfacing.

## The pitch (ours originally)
"See what a change will hit before it ships": traverse Teamwork Graph from a Jira issue/PR to
linked issues, services, incidents, concurrent changes, decision pages, and people — emit a
deterministic risk/confidence score. Logic was sound: graph traversal over real data, deterministic
output, no flaky NLP.

## Why rejected
1. **Saturation:** minimum 8 distinct Codegeist 2026 repos found on GitHub alone (see
   `../01-research/03-competitor-landscape.md`), likely more on Devpost; plus a shipping Marketplace
   app ("Group Blast Radius", Lintelworks). Innovation (20% of score) ≈ dead on arrival.
2. **Predictability:** "walk the graph to see what breaks" is the most literal interpretation of
   *build with context, ship with confidence* over a product called the Teamwork Graph.
   Hundreds of entrants converge on it independently.
3. **Template smell:** several blast-radius repos share identical AI-template scaffolding
   (cryptographic seal + deterministic policy engine + all 4 bonuses). Judges will pattern-match.
4. **Platform gap:** honest versions need arbitrary graph/Cypher traversal — EAP-gated.
   Curated-only versions are thinner than their demos imply.

## Rule going forward
If a proposed idea can be described as *"the obvious thing built on the Teamwork Graph,"*
assume 5–50 other teams are building it. Require a white-space check (Devpost + GitHub search)
before committing scenario time.
