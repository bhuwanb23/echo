# Risks, Caveats & Open Questions

> The honest-pushback file. Read before committing — several claims in the raw conversations
> were explicitly flagged *by the agents themselves* as unverified.

## 🔴 Blockers / must-check-today

1. **Teamwork Graph access status.** Curated queries = Preview (usable now). Full Cypher/persisted
   queries = EAP (apply, test orgs only). *Action:* confirm on Atlassian docs/changelog which bucket
   each query we need sits in; test on a free site/org. Never put EAP on the critical path.
2. **Devpost gallery unverified.** One pass admitted it could not fetch the gallery; competitor lists
   (blast-radius repos, "Handoff Brief", white-space claims for Signal) are GitHub/secondhand-sourced.
   *Action:* manually search the Codegeist 2026 Devpost gallery for: blast, radius, signal,
   notification, triage, tempo, drift, handoff. Log dated results in `../appendix/source-notes.md`.
3. **Notification/activity data access.** Signal assumes we can fetch a user's recent notifications/activity
   via actions + Jira APIs. *Action:* spike this first (Day 1). If API access is awkward, pivot criteria
   favour Tempo (sprint snapshot/diff needs only issue data).

## 🟠 Product risks

4. **Rubric triviality (Signal's main risk).** "Assigned to me = high" reads as a toy to judges.
   The defensible version needs the full chain: you → team → team projects → issues → cross-links →
   actor relationship. Invest in rubric design + explanation strings; show a scoring audit view in demo if time.
5. **Explanation quality.** A score without a crisp *why* ("blocks PROJ-123, assigned to you, by Sarah on your team")
   loses the Design/Impact points. Explanation templates are a feature, not garnish.
6. **Novelty beyond the hackathon.** Drift's lesson: judges score innovation against the world, not just
   the entrant pool. Signal must be framed as *relationship-aware triage* (graph reasoning), not "a filter."
7. **Template resemblance.** Avoid the shared AI-template aesthetic (crypto seals, policy-engine jargon,
   identical naming/demo structure to blast-radius repos). Keep product voice specific and human.

## 🟡 Evidence-quality caveats

8. **Cost figures are sweep-reported, source-hopping** ($47–78K/dev/yr; $500K–2M/yr; 21%/14% Bloomfire-HBR;
   23-min recovery). Fine for internal prioritisation; **re-verify primary sources** before quoting in
   submission text or video — judges check.
9. **Winner list (2022–2025)** as reported by the sweep; re-verify titles/years against Atlassian archives
   before public citation. The *pattern* (5 rules) is safe to rely on.
10. **Platform specifics drift:** module names, scope strings, 25-row paging, `rovo:mcp` limits, dates
    (Preview 15 Oct 2026; curated page 25 Sep 2026). Confirm against live Forge docs during build; this
    folder is a snapshot of the research conversation, not live documentation.

## ❓ Open questions for the team

- Final category: Software Teams vs Business Teams for Signal? (Decide after Devpost crowd check.)
- Delivery surface order: Rovo chat first, Confluence brief second, Jira panel third?
- Schedule model: on-demand brief only for MVP? Scheduled daily brief needs trigger/hosting decisions.
- Test org data: do we have (or can we seed) a noisy inbox + multi-team projects for the demo?
- Marketplace listing: who owns the listing/pricing/support story if we chase that bonus?
