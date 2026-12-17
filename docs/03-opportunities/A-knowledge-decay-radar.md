# A — Knowledge Decay Radar

**Status:** Superseded (Pass-1 candidate; absorbed into ContextPilot, then dropped).

## Pitch
Auto-detect stale Confluence pages via Teamwork Graph: when a Jira epic closes or a Bitbucket
repo's architecture changes, find pages referencing the old state and proactively notify owners —
*"This page references API v2.3; your team shipped v3.0 two weeks ago. Here's a suggested update."*
Surface a per-space **Knowledge Health Score**.

## Why it looked strong
- Attacks the #1 Confluence pain (knowledge rot: 21% of time searching, 14% recreating).
- Non-trivial graph use (code/work change ⇒ doc staleness); Rovo + Graph bonus-eligible.

## Why it was dropped
- The most *obvious* reading of the Confluence pain — crowded in expectation, and half of the
  ContextPilot hybrid that the competitor sweep undermined.
- Staleness inference ("references completed/changed work") is fuzzier than pure relationship joins;
  closer to the NLP-ish territory the later passes deliberately avoided.
- Health-score dashboard framing violates winner rule #2 (in-product, comes-to-you) unless pushed as alerts.

## Salvageable parts
- Owner-notification with a *specific suggested fix* (not just a score).
- Flag-stale-docs as a feature inside Onboarding Autopilot (C) / Signal briefs.
