/**
 * Forge Storage key builders (Phase 1 §1.2). Single source of truth —
 * no dynamic key construction outside this module / the storage wrapper.
 *
 * Key → value schema map:
 *   echo:team:{teamId}:sprint:{sprintId}        → SprintSnapshot
 *   echo:team:{teamId}:patterns:latest          → DetectedPattern[]
 *   echo:team:{teamId}:patterns:history:{id}    → DetectedPattern[]
 *   echo:team:{teamId}:retro-actions            → RetroAction[]
 *   echo:org:resolver-index                     → Record<string, ResolverRecord>
 *   echo:config:{teamId}                        → TeamConfig
 *   echo:issue-index:{issueKey}                 → IssueIndexValue
 *   echo:org:teams                              → TeamRegistryEntry[]
 *   echo:team:{teamId}:health:latest            → HealthScore
 *   echo:team:{teamId}:notification:latest      → NotificationRecord
 *   echo:org:scanner-status                     → ScannerStatus
 */

export const sprintSnapshotKey = (teamId: string, sprintId: string): string =>
  `echo:team:${teamId}:sprint:${sprintId}`

export const teamSprintPrefix = (teamId: string): string => `echo:team:${teamId}:sprint:`

export const patternsLatestKey = (teamId: string): string =>
  `echo:team:${teamId}:patterns:latest`

export const patternsHistoryKey = (teamId: string, sprintId: string): string =>
  `echo:team:${teamId}:patterns:history:${sprintId}`

export const retroActionsKey = (teamId: string): string => `echo:team:${teamId}:retro-actions`

export const teamConfigKey = (teamId: string): string => `echo:config:${teamId}`

export const issueIndexKey = (issueKey: string): string => `echo:issue-index:${issueKey}`

export const ORG_RESOLVER_INDEX_KEY = 'echo:org:resolver-index'

/** Phase 4: teams known to ECHO (populated by configure/snapshotSprint). */
export const ORG_TEAMS_KEY = 'echo:org:teams'

/** Phase 4: most recent HealthScore per team (previous-score trend source). */
export const healthLatestKey = (teamId: string): string =>
  `echo:team:${teamId}:health:latest`

/** Phase 5: most recent proactive RESPOND notification per team. */
export const notificationLatestKey = (teamId: string): string =>
  `echo:team:${teamId}:notification:latest`

/** Phase 6: last scanner run summary (admin Scanner Status section). */
export const ORG_SCANNER_STATUS_KEY = 'echo:org:scanner-status'
