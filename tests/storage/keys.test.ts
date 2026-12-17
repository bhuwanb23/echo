import { describe, expect, it } from 'vitest'

import {
  ORG_RESOLVER_INDEX_KEY,
  issueIndexKey,
  patternsHistoryKey,
  patternsLatestKey,
  retroActionsKey,
  sprintSnapshotKey,
  teamConfigKey,
  teamSprintPrefix,
} from '../../src/storage/keys.js'

describe('Forge Storage keys (locked §7)', () => {
  it('builds team-scoped keys', () => {
    expect(sprintSnapshotKey('t1', '42')).toBe('echo:team:t1:sprint:42')
    expect(teamSprintPrefix('t1')).toBe('echo:team:t1:sprint:')
    expect(patternsLatestKey('t1')).toBe('echo:team:t1:patterns:latest')
    expect(patternsHistoryKey('t1', '42')).toBe('echo:team:t1:patterns:history:42')
    expect(teamConfigKey('t1')).toBe('echo:config:t1')
    expect(retroActionsKey('t1')).toBe('echo:team:t1:retro-actions')
  })

  it('builds org/issue keys', () => {
    expect(ORG_RESOLVER_INDEX_KEY).toBe('echo:org:resolver-index')
    expect(issueIndexKey('PROJ-142')).toBe('echo:issue-index:PROJ-142')
  })
})
