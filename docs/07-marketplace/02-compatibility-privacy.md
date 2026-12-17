# ECHO — Compatibility & Privacy/Security Declarations (§10.2, §10.3)

Marketplace declaration copy. The privacy section was written **from the implemented
Zod schemas and storage layer**, not from aspirational spec text — three corrections to
the §10.3 draft were needed (see "Corrections" at the end). User decision (Phase 10):
honest declaration, listing-only, no storage-minimisation code change.

## Compatibility declaration (§10.2)

| Product | Supported | Reason |
|---|---|---|
| Jira Software Cloud | ✅ | ECHO is built on the scrum board/sprint model: sprint snapshots, board-scoped issue queries, changelog analysis. |
| Jira Work Management | ❌ | No sprint/board concept to snapshot — ECHO's signals do not exist there. |
| Confluence Cloud | ✅ (retro-page integration only) | ECHO reads a linked retro page's action-item table to track follow-through. No other Confluence content is accessed. |
| Data Center | ❌ | ECHO is a Forge app; Forge is Cloud-only. |

## Privacy & Security declaration (§10.3)

**Data stored** — in Atlassian-hosted Forge Storage (`@forge/kvs`), scoped to the installing site:

- **Sprint metadata:** sprint id/name, board id, team id/name, start/end/completion timestamps.
- **Jira issue metadata (per snapshot):** issue key and **summary (title)**; assignee and resolver account ids; status history (status names + timestamps); timestamps the issue was added to/completed in the sprint and any sprint it was carried from; labels and components; linked-issue keys, link types and directions; **comment count only**; attribution of external blockers (blocking account id + team) and scope injectors (account id + team).
- **Team aggregates:** velocity, completion rate, completion-timing buckets, distinct external-blocker-team counts, health score (0–100) and its history.
- **Detected patterns:** pattern type, severity, trend, sprint window, and structural evidence (sprint names and metrics; related issues by key + summary).
- **Retro actions:** sprint/pattern linkage, the **action text** entered by a user or imported from a linked Confluence retro page's action table, owner account id, created/resolved timestamps, linked page id.
- **Resolver index:** per-resolver aggregates keyed by account id — display name, team id/name, manager account id/name, resolved issue keys, average resolution days, most frequent labels/components, last-resolved timestamp.
- **Configuration & operations:** team config (board id, velocity metric, lookback, thresholds, Scrum Master account id, enabled flag), the latest RESPOND notification record, and scanner run status.

**Data NOT stored:**

- Issue **descriptions** and comment **text** (comment volume is stored as a count only).
- Confluence page body content (only the retro action table's rows are imported).
- Anything outside the fields listed above; ECHO reads no other user-generated content into storage.

**Processing & transfer:**

- **No external API calls outside Atlassian APIs.** All Jira/Confluence/Teamwork Graph access goes through Forge's `api.asUser()` with the app's declared permission scopes (`read:jira-work`, `write:jira-work`, `read:board-scope:jira-software`, `read:sprint:jira-software`, `read:issue:jira-software`, `read:graph:jira`, `read:graph:confluence`, `read:confluence-content.all`, `storage:app`). No third-party processors, no analytics, no tracking.
- **Storage:** Forge Storage (Atlassian-hosted, region-local to the site). No credentials or secrets are handled by the app; there is no `process.env` secret usage in `src/` (verified by grep audit, Phase 9).
- **Deletion:** an admin can delete a team's data or all ECHO data at any time via the `clear-data` action / Admin page; scanner and snapshot state lives only in the storage keys above.

## Corrections to the §10.3 draft (internal note — do not paste to Marketplace)

The spec draft claimed summaries/descriptions and all user-generated content are not
stored, and that resolver metrics are anonymous. Against the implemented schemas
(`src/types/snapshot.ts`, `retro.ts`, `resolver.ts`, `issueIndex.ts`) that is inaccurate
in three places, corrected in the declaration above:

1. Issue **summary (title) is stored** — it is part of `IssueDetail` and is used in
   pattern evidence and the issue index (badges).
2. Retro **action text is stored** (user-entered / Confluence-imported) — it is the
   feature's core record for follow-through tracking.
3. Resolver records are **keyed by account id with display name** — they must be
   identifiable for REACH to name an escalation contact; only aggregates (averages,
   top labels/components) are computed, never issue content beyond keys + labels.

Descriptions, comment text, and page bodies genuinely are never persisted.
