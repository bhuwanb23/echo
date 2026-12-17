# Full Scope §1–4 — Problem, Product, 8 Patterns, 20 Signals

## §1 Problem (unchanged)
**The Groundhog Day Problem:** same failures repeat for months — same blocker team, same scope
injector, same bottleneck person, retro actions forgotten by Monday — because Jira has zero
cross-sprint memory, no pattern detection, no accountability layer.

## §2 Product
> A Rovo agent that detects recurring failure patterns across your sprints and routes you to the
> fix before the cycle repeats.
| Verb | Function | Surfaces |
|---|---|---|
| RECALL | Recurring → history + who fixed it | Agent message, Issue Panel badge, Project Page |
| REACH | Novel → org-wide resolver | Agent message, MCP |
| RESPOND | Proactive sprint-close alert → forecast + risks | Scheduled trigger → agent message + Jira comment |

## §3 Eight deterministic patterns (window = last **8** sprints; all structural, zero NLP)
1. **Recurring External Blocker** — signal: blocker links, blockerTeam ≠ yourTeam.
   Rule: same blockerTeam in ≥3/8. Alert: count + avg resolution. Action: resolver profile +
   blocker issues + blocker team lead (`userManager`).
2. **Chronic Scope Injection** — signal: `created`/changelog > sprint `startDate`.
   Rule: same injectorTeam/individual in ≥3/8. Alert: sprints, avg items/sprint, primary injector.
   Action: injected issues + injector's manager.
3. **Retro Action Not Followed Through** — signal: stored retro action (manual/Confluence) + recurrence.
   Rule *(refined)*: pattern X in Sprint N **and** retro action for X from N−1 or N−2.
   Alert: retro quote + recurrence sprints. Action: original action + evidence + escalate suggestion.
4. **Velocity Decay** — signal: `completionRate`. Rule: decline ≥3 consecutive sprints.
   Action: link strongest correlating drag pattern.
5. **Bottleneck Person** — signal: assignee on resolved blockers. Rule: same resolver ≥3/8.
   Action: resolution history + cross-train candidates (`teamworkGraph_teamUsers`).
6. **Carry-Over Cascade** *(new)* — signal: same `issueKey` in sprints N, N+1, N+2 incomplete/re-added.
   Rule: ≥2 issues carried over ≥3 consecutive sprints. Alert: keys, consecutive count, combined age.
   Action: stuck issues + assignee + blocker-vs-deprioritized analysis.
7. **Late Completion Clustering** *(new)* — signal: `resolutionDate` vs sprint `endDate`.
   Rule: ≥60% of completions in final 20% of sprint, for ≥3 sprints. Action: early/late breakdown +
   correlation with injection timing.
8. **Cross-Team Dependency Concentration** *(new)* — signal: distinct `blockerTeamId` count/sprint.
   Rule: ≥3 distinct external blocker teams in one sprint, recurring ≥2 sprints.
   Action: dependency map (teams + counts) + consolidation suggestion.

Trend (new, all patterns): compare presence sprints 1–4 vs 5–8 → ▲ worsening / ▼ improving / ─ stable (+🆕 new).
Severity: critical ≥6/8 · high ≥4/8 · medium ≥3/8 (threshold).

## §4 Twenty structural signals (complete list, all deterministic ✅)
Blocker links · blocker assignee · assignee's team (`userTeams`) · blocker duration ·
issue `created` vs sprint start · sprint changelog additions · injected reporter · reporter's team ·
completion rate · `resolutiondate` · same issue across sprints (changelog sprint changes) ·
comment count · comment authors · comment authors' teams · assignee of resolved issues ·
sprint start/end (Agile API) · manager chain (`userManager`) · team members (`teamUsers`) ·
team active projects (`teamActiveProjects`) · story points if used (`story_points`).
