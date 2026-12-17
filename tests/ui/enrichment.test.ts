import { describe, expect, it } from 'vitest'

import { enrichIssueIndex } from '../../src/actions/shared.js'
import { createForgeStorage } from '../../src/storage/forgeStorage.js'
import { createDefaultTeamConfig } from '../../src/types/index.js'

import { FakeStorageClient } from '../api/fakes.js'
import { ISO, issueDetail, validPattern, validSnapshot } from '../types/fixtures.js'

const config = createDefaultTeamConfig('horizon', 7)

describe('enrichIssueIndex (Phase 6 issue-panel linkage)', () => {
  it('writes carry-over + injected entries when those patterns are active', async () => {
    const storage = createForgeStorage(new FakeStorageClient())
    const snapshot = validSnapshot()
    const patterns = [
      validPattern({ patternId: 'carry-over-cascade', active: true }),
      validPattern({ patternId: 'chronic-scope-injection', active: true }),
    ]
    await enrichIssueIndex(storage, snapshot, patterns, config)

    const carried = await storage.getIssueIndex('PROJ-2')
    expect(carried?.teamId).toBe('horizon')
    expect(carried?.patternIds).toEqual(['carry-over-cascade'])
    expect(carried?.entries).toEqual([
      { patternId: 'carry-over-cascade', role: 'carryOver', sprintId: '45', summary: '' },
    ])

    const injected = await storage.getIssueIndex('PROJ-3')
    expect(injected?.patternIds).toEqual(['chronic-scope-injection'])
    expect(injected?.entries[0]?.role).toBe('injected')
  })

  it('writes nothing when no relevant pattern is active', async () => {
    const storage = createForgeStorage(new FakeStorageClient())
    const patterns = [validPattern({ patternId: 'carry-over-cascade', active: false })]
    await enrichIssueIndex(storage, validSnapshot(), patterns, config)
    await expect(storage.getIssueIndex('PROJ-2')).resolves.toBeNull()
  })

  it('maps blocked issues and external blocker records to recurring-external-blocker', async () => {
    const storage = createForgeStorage(new FakeStorageClient())
    const snapshot = validSnapshot({
      issues: [
        issueDetail({ key: 'PROJ-1', summary: 'Blocked work', externalBlockerTeamId: 'auth' }),
      ],
      externalBlockers: [
        {
          issueKey: 'AUTH-9',
          blockerAccountId: 'acc-dana',
          blockerTeamId: 'auth',
          blockerTeamName: 'Auth Squad',
          detectedAt: ISO,
        },
      ],
    })
    const patterns = [validPattern({ patternId: 'recurring-external-blocker', active: true })]
    await enrichIssueIndex(storage, snapshot, patterns, config)

    const blocked = await storage.getIssueIndex('PROJ-1')
    expect(blocked?.entries).toEqual([
      {
        patternId: 'recurring-external-blocker',
        role: 'blocked',
        sprintId: '45',
        summary: 'Blocked work',
      },
    ])
    const blocker = await storage.getIssueIndex('AUTH-9')
    expect(blocker?.entries[0]?.role).toBe('blocker')
    expect(blocker?.teamId).toBe('horizon')
  })

  it('maps completions inside the late window to late-completion-clustering only', async () => {
    const storage = createForgeStorage(new FakeStorageClient())
    // Sprint 2026-12-01 → 2026-12-15, default lateWindowPercent 0.2 → late from ~12-12.
    const snapshot = validSnapshot({
      issues: [
        issueDetail({ key: 'PROJ-1', completedAt: '2026-12-14T09:00:00.000Z' }),
        issueDetail({
          key: 'PROJ-2',
          summary: 'Early finisher',
          completedAt: '2026-12-03T09:00:00.000Z',
        }),
      ],
      carriedOverIssueKeys: [],
      injectedIssueKeys: [],
      externalBlockers: [],
    })
    const patterns = [validPattern({ patternId: 'late-completion-clustering', active: true })]
    await enrichIssueIndex(storage, snapshot, patterns, config)

    expect((await storage.getIssueIndex('PROJ-1'))?.entries[0]?.role).toBe('lateCompleted')
    await expect(storage.getIssueIndex('PROJ-2')).resolves.toBeNull()
  })

  it('replaces this sprint entries but preserves prior sprints and unions patternIds', async () => {
    const storage = createForgeStorage(new FakeStorageClient())
    await storage.setIssueIndex('PROJ-2', {
      patternIds: ['velocity-decay'],
      teamId: 'horizon',
      entries: [
        { patternId: 'velocity-decay', role: 'carryOver', sprintId: '44', summary: 'old' },
        { patternId: 'carry-over-cascade', role: 'carryOver', sprintId: '45', summary: 'stale' },
      ],
    })
    const patterns = [validPattern({ patternId: 'carry-over-cascade', active: true })]
    await enrichIssueIndex(storage, validSnapshot(), patterns, config)

    const index = await storage.getIssueIndex('PROJ-2')
    expect(index?.patternIds).toEqual(['velocity-decay', 'carry-over-cascade'])
    expect(index?.entries.map((entry) => entry.sprintId)).toEqual(['44', '45'])
    expect(index?.entries[1]?.summary).toBe('')
  })
})
