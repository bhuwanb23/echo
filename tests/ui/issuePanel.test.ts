import { describe, expect, it } from 'vitest'

import { createForgeStorage } from '../../src/storage/forgeStorage.js'
import { createIssuePanelMethods } from '../../src/ui/issuePanel.js'

import { FakeStorageClient } from '../api/fakes.js'
import { validPattern } from '../types/fixtures.js'

describe('issuePanel resolver getIssueBadges', () => {
  it('returns [] when the issue has no index', async () => {
    const methods = createIssuePanelMethods({
      storage: createForgeStorage(new FakeStorageClient()),
    })
    await expect(methods.getIssueBadges({ issueKey: 'PROJ-404' })).resolves.toEqual({ badges: [] })
  })

  it('returns [] when patternIds is empty', async () => {
    const storage = createForgeStorage(new FakeStorageClient())
    await storage.setIssueIndex('PROJ-1', { patternIds: [], teamId: 'horizon', entries: [] })
    const methods = createIssuePanelMethods({ storage })
    await expect(methods.getIssueBadges({ issueKey: 'PROJ-1' })).resolves.toEqual({ badges: [] })
  })

  it('joins index patternIds against latest ACTIVE patterns only', async () => {
    const storage = createForgeStorage(new FakeStorageClient())
    await storage.setIssueIndex('PROJ-1', {
      patternIds: ['carry-over-cascade', 'velocity-decay'],
      teamId: 'horizon',
      entries: [],
    })
    await storage.setLatestPatterns('horizon', [
      validPattern({ patternId: 'velocity-decay', active: false, title: 'Velocity Decay' }),
      validPattern({ patternId: 'bottleneck-person', active: true, title: 'Bottleneck' }),
      validPattern({
        patternId: 'carry-over-cascade',
        active: true,
        title: 'Carry-Over Cascade',
        severity: 'high',
        sprintCount: 4,
        windowCount: 8,
      }),
    ])
    const methods = createIssuePanelMethods({ storage })
    const out = await methods.getIssueBadges({ issueKey: 'PROJ-1' })
    expect(out.badges).toEqual([
      {
        patternId: 'carry-over-cascade',
        title: 'Carry-Over Cascade',
        severity: 'high',
        sprintCount: 4,
        windowCount: 8,
      },
    ])
  })

  it('rejects malformed payloads', async () => {
    const methods = createIssuePanelMethods({ storage: createForgeStorage(new FakeStorageClient()) })
    await expect(methods.getIssueBadges({})).rejects.toThrow()
    await expect(methods.getIssueBadges(null)).rejects.toThrow()
  })
})
