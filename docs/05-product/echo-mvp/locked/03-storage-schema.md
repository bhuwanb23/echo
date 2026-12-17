# Locked Spec §6 — Forge Storage Schema (implement verbatim)

## 1. Sprint Snapshot
Key: `echo:team:{teamId}:sprint:{sprintId}`
```json
{
  "sprintId": "string", "sprintName": "string", "teamId": "string",
  "startDate": "ISO string", "endDate": "ISO string",
  "committed": 0, "completed": 0, "completionRate": 0.0,
  "blockers": [{
    "blockedIssueKey": "string", "blockerIssueKey": "string",
    "blockerTeamId": "string", "blockerTeamName": "string",
    "resolverAccountId": "string", "resolverName": "string",
    "durationHours": 0, "resolved": true
  }],
  "injections": [{
    "issueKey": "string", "reporterAccountId": "string", "reporterName": "string",
    "injectorTeamId": "string", "injectorTeamName": "string", "addedDate": "ISO string"
  }],
  "retroActions": [{
    "text": "string (manual entry or linked Confluence)",
    "relatedPattern": "e.g. recurring-external-blocker:auth-squad",
    "status": "open | done"
  }]
}
```

## 2. Org Resolver Index
Key: `echo:org:resolver:{resolverTeamId}`
```json
{
  "teamId": "string", "teamName": "string",
  "resolutions": [{
    "blockedTeamId": "string", "blockedTeamName": "string",
    "blockerTeamId": "string", "blockerTeamName": "string",
    "resolverAccountId": "string", "resolverName": "string",
    "avgDurationHours": 0, "sprintIds": ["string"], "count": 0
  }]
}
```

## 3. Detected Patterns (latest)
Key: `echo:team:{teamId}:patterns:latest`
```json
{
  "generatedAt": "ISO string", "sprintId": "string",
  "patterns": [{
    "type": "recurring-external-blocker | chronic-scope-injection | retro-not-followed | velocity-decay | bottleneck-person",
    "severity": "high | medium",
    "summary": "string",
    "evidence": {}, "actionPath": {}
  }]
}
```

Ops needed: `storage.set/get` + prefix query (`storage.query().where()`) to list a team's sprints.
Verify Forge Storage per-value size limit + query syntax on Day 1 (Risk: split snapshots if needed).
Supersedes draft schemas in `../01-snapshot-schema.md` / `../04-recall-reach-memory-layer.md` where they differ.
