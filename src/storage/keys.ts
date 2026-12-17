/** Forge Storage key builders (locked §7). Single source of truth. */

export const sprintSnapshotKey = (teamId: string, sprintId: string): string =>
  `echo:team:${teamId}:sprint:${sprintId}`

export const teamSprintPrefix = (teamId: string): string => `echo:team:${teamId}:sprint:`

export const patternsLatestKey = (teamId: string): string =>
  `echo:team:${teamId}:patterns:latest`

export const patternsHistoryKey = (teamId: string, sprintId: string): string =>
  `echo:team:${teamId}:patterns:history:${sprintId}`

export const teamConfigKey = (teamId: string): string => `echo:config:${teamId}`

export const issueIndexKey = (issueKey: string): string => `echo:issue-index:${issueKey}`

export const ORG_RESOLVER_INDEX_KEY = 'echo:org:resolver-index'
