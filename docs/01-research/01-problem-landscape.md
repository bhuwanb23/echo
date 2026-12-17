# 01 — Problem Landscape (Empathize Stage)

> Source: multi-agent literature/community sweep. Figures below are as reported in that sweep —
> re-verify primary sources before quoting them in a submission/video. See `../appendix/source-notes.md`.

## The 5 mega-problems

### 🔥 1. Knowledge Rot — stale, untrusted documentation
- Old Confluence pages surface in search; users stop trusting the knowledge base and
  create parallel stores (Teams, SharePoint, email, local drives) — defeating the point.
- Confluence has versioning but no enforced review/approval/expiry workflows;
  manual governance ⇒ administrative overhead ⇒ pages outlive their accuracy.
- **Cost:** poor docs ≈ **$500K–$2M/yr** for a mid-sized eng org (productivity, delays, rework).
- **Bloomfire / HBR:** employees spend **21%** of time searching for knowledge,
  **14%** recreating information they couldn't find.
- **Onboarding:** 28 days to first production contribution without good docs vs **3–5 days** with them;
  typical ramp 4 weeks (good docs) vs **12+ weeks** (poor docs); seniors spend **20–30%** of time mentoring.
- **AI-readiness angle:** an org that can't maintain a trusted KB lacks the discipline for dependable AI.

### 🔥 2. Context Switching — the ~$50K/developer/year tax
- UC Irvine: **~23 minutes** to recover deep focus after a major interruption.
- 2025/26 industry data: **12–15 major switches/day** ⇒ **4.5+ hours/day** of lost deep focus.
- APA (Rubinstein, Meyer & Evans): task switching can cost up to **40%** of productive time.
- Atlassian State of Developer Experience: tool-switching is a **top-3 developer productivity drag**.
- **Cost:** ≈ **$47K–$50K/developer/year** (CodePulse/TeamCamp analyses; another cited figure: ~$78K).
- Weinberg: productivity loss 2 projects → 20%, 3 → 40%, 4 → 60%.
- Atlassian-ecosystem root cause: constant switching across Confluence/SharePoint/Teams/Jira.

### 🔥 3. Jira is overwhelming for non-engineering teams
- Jira "speaks developer": epics, stories, points, sprints, velocity, backlogs, JQL.
- Permission/scheme/workflow complexity needs a dedicated admin or hours of docs;
  confusion across Jira Software Space vs Confluence Space vs Jira Project.
- New-navigation UI heavily criticized as chaotic; key functions buried, more clicks for daily tasks.
- De facto industry answer today: Jira for engineering, monday.com/Asana for everyone else.

### 🔥 4. Poor visualisation & analytics in Jira
- Built-ins are rigid/predefined (e.g. velocity charts); little flexibility.
- No native Gantt in standard plans; no resource-allocation/budget tracking;
  no way to track "meta-task" work without contorting workflows or spawning issues.

### 🔥 5. Notification noise & information overload
- Users spend too much time sifting notifications and managing issues in Jira.
- Jira emails on *every* update by default ⇒ low signal-to-noise ⇒ people disable
  notifications entirely and miss the one that mattered.
- Remote-first orgs without strong KBs: seniors/managers average **7.5 hrs/week**
  answering questions that written docs could resolve.
- Community evidence (later pass): Jason Sachs — notification is "unwieldy and has low
  signal-to-noise ratio"; users feel they're "fighting the tool instead of working with it."

## Cross-cutting insight

Every mega-problem above is at root a **context problem**: the right information exists *somewhere*
in the graph (Jira ↔ Confluence ↔ code ↔ people, per Atlassian's Teamwork Graph framing)
but doesn't reach the right person, in the right place, at the right time. That is the design brief
for all opportunities in [`../03-opportunities/`](../03-opportunities/README.md).

## Sources cited in the sweep (verify before external use)

UC Irvine (Gloria Mark et al.); APA / Rubinstein-Meyer-Evans; Bloomfire via HBR;
Atlassian State of Developer Experience Report; CodePulse (2025); TeamCamp studies;
Weinberg (project-count productivity); community reviews incl. Jason Sachs.
