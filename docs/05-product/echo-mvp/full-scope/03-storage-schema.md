# Full Scope §7 — Storage Schema (complete; supersedes locked §6)

> ⚠️ **Superseded in detail by Phase 1 implementation (canonical):** `src/types/*.ts` Zod schemas.
> Phase 1 field names win (`plannedIssueKeys`, `issues[]`, `velocity`, `patternId`,
> `sprintLookback`, flat `Record<accountId, ResolverRecord>`, `HealthScore` object,
> `echo:team:{teamId}:retro-actions` key); full-scope-only fields retained in code are listed
> in the Phase 1 plan. Treat the JSON below as historical design intent, not the build schema.

All in Forge Storage. Pre-aggregated snapshots (typically <5KB — see 32KB note in `07-…`).

## 1. Sprint Snapshot — `echo:team:{teamId}:sprint:{sprintId}`
```json
{ "sprintId":"", "sprintName":"", "boardId":"", "teamId":"", "teamName":"",
  "startDate":"", "endDate":"",
  "committed":0, "completed":0, "completionRate":0.0,
  "storyPointsCommitted":null, "storyPointsCompleted":null,
  "blockers":[{ "blockedIssueKey":"", "blockedIssueSummary":"", "blockerIssueKey":"",
    "blockerTeamId":"", "blockerTeamName":"", "resolverAccountId":"", "resolverName":"",
    "durationHours":0, "resolved":true, "resolvedDate":null }],
  "injections":[{ "issueKey":"", "issueSummary":"", "reporterAccountId":"", "reporterName":"",
    "injectorTeamId":"", "injectorTeamName":"", "addedDate":"", "daysAfterSprintStart":0 }],
  "carryOvers":[{ "issueKey":"", "issueSummary":"", "assigneeAccountId":"", "assigneeName":"",
    "consecutiveSprintCount":0, "firstSeenSprintId":"", "ageDays":0 }],
  "completionTiming": { "earlyCount":0, "middleCount":0, "lateCount":0, "latePercentage":0.0 },
  "externalBlockerTeams":[{ "teamId":"", "teamName":"", "blockCount":0 }],
  "distinctExternalBlockerTeamCount":0,
  "retroActions":[{ "text":"", "ownerAccountId":null, "ownerName":null,
    "relatedPatternType":null, "source":"confluence|manual", "confluencePageId":null, "status":"open|done" }],
  "snapshotCreatedAt":"", "issueCount":0, "issueKeys":[] }
```

## 2. Org Resolver Index — `echo:org:resolver-index` ⚠️ key changed from locked spec
```json
{ "lastUpdated":"",
  "resolvers":[{ "resolverAccountId":"", "resolverName":"", "resolverTeamId":"", "resolverTeamName":"",
    "managerId":null, "managerName":null,
    "resolutions":[{ "blockerTeamId":"", "blockerTeamName":"", "blockedTeamId":"", "blockedTeamName":"",
      "count":0, "avgDurationHours":0, "lastSprintId":"", "sprintIds":[] }] }] }
```

## 3. Detected Patterns — `echo:team:{teamId}:patterns:latest`
```json
{ "generatedAt":"", "sprintId":"", "windowSize":8, "healthScore":0,
  "patterns":[{ "type":"recurring-external-blocker|chronic-scope-injection|retro-not-followed|velocity-decay|bottleneck-person|carry-over-cascade|late-completion-clustering|dependency-concentration",
    "active":true, "severity":"critical|high|medium", "trend":"worsening|improving|stable|new",
    "trendDetail":{"firstHalfCount":0,"secondHalfCount":0},
    "summary":"", "sprintCount":0, "windowCount":8,
    "evidence":{ "/* pattern-specific: blockerTeam*, avgDurationHours, lastResolver*, issues[], retroActionText… */" },
    "actionPath":{ "people":[{ "accountId":"", "name":"", "role":"", "teamName":"" }],
                   "issues":[{ "key":"", "summary":"" }], "suggestion":"" } }] }
```
History copy: `echo:team:{teamId}:patterns:history:{sprintId}` (same structure).

## 4. Team Configuration — `echo:config:{teamId}`
```json
{ "enabled":true, "windowSize":8,
  "thresholds":{ "recurringBlocker":3, "chronicInjection":3, "velocityDecaySprints":3,
    "bottleneckPerson":3, "carryOverSprints":3, "lateCompletionPct":60, "dependencyConcentration":3 },
  "retroConfluenceSpaceKey":null, "echoTrackingIssueKey":null, "scrumMasterAccountId":null }
```
(windowSize configurable 4–12; thresholds configurable via Admin/agent `configure`.)

## 5. Issue-to-Pattern Index — `echo:issue-index:{issueKey}` (Issue Panel lookup, no render-time APIs)
```json
{ "patterns":[{ "type":"", "role":"blocked|blocker|injected|carryOver|lateCompleted",
                "teamId":"", "sprintId":"", "summary":"" }] }
```
