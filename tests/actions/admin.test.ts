import { describe, expect, it } from 'vitest'

import { createClearDataHandler } from '../../src/actions/clearData.js'
import { createSeedDemoDataHandler } from '../../src/actions/seedDemo.js'
import { createForgeStorage } from '../../src/storage/forgeStorage.js'
import { ResolverRecordSchema, HealthScoreSchema } from '../../src/types/index.js'
import { createDefaultTeamConfig } from '../../src/types/index.js'
import type { HandlerEvent } from '../../src/types/index.js'

import { FakeStorageClient, FakeTransport, jsonResponse } from '../api/fakes.js'
import { ISO, validPattern, validSnapshot } from '../types/fixtures.js'

const event = (payload: Record<string, unknown>): HandlerEvent => ({ payload })

describe('seedDemoData action (Phase 7 seeder; full suite in seedDemo.test.ts)', () => {
  it('confirm gate enforced by schema; confirm=true seeds', async () => {
    const handler = createSeedDemoDataHandler({
      storage: createForgeStorage(new FakeStorageClient()),
      nowIso: () => ISO,
    })
    await expect(handler(event({ confirm: false }))).resolves.toEqual({
      success: false,
      teamsSeeded: 0,
      sprintsSeeded: 0,
      patternsGenerated: 0,
    })
    await expect(handler(event({ confirm: true }))).resolves.toMatchObject({
      success: true,
      teamsSeeded: 3,
      sprintsSeeded: 24,
    })
    await expect(handler(event({}))).rejects.toThrow()
  })
})

function listTransport(): FakeTransport {
  return new FakeTransport({
    jira: async () =>
      jsonResponse({
        values: [
          {
            id: 45,
            name: 'Sprint 45',
            state: 'closed',
            startDate: '2026-12-01T09:00:00.000Z',
            endDate: '2026-12-15T09:00:00.000Z',
          },
        ],
        isLast: true,
        startAt: 0,
        maxResults: 50,
      }),
  })
}

async function seededStorage() {
  const client = new FakeStorageClient()
  const storage = createForgeStorage(client)
  await storage.setConfig('horizon', createDefaultTeamConfig('horizon', 7))
  await storage.setConfig('platform', createDefaultTeamConfig('platform', 9))
  await storage.setSnapshot('horizon', '45', validSnapshot())
  await storage.setLatestPatterns('horizon', [validPattern()])
  await storage.setPatternHistory('horizon', '45', [validPattern()])
  await storage.setIssueIndex('PROJ-1', { patternIds: [], teamId: 'horizon', entries: [] })
  await storage.setRetroActions('horizon', [
    {
      sprintId: '45',
      patternId: null,
      actionText: 'An action',
      createdAt: ISO,
      resolvedAt: null,
      linkedPageId: null,
      ownerAccountId: null,
    },
  ])
  await storage.setLatestHealth('horizon', HealthScoreSchema.parse({
    teamId: 'horizon',
    score: 80,
    breakdown: [],
    computedAt: ISO,
  }))
  await storage.setTeamRegistry([
    { teamId: 'horizon', teamName: 'Horizon Squad' },
    { teamId: 'platform', teamName: 'Platform' },
  ])
  await storage.setResolverIndex({
    'acc-1': ResolverRecordSchema.parse({
      accountId: 'acc-1',
      displayName: 'Ana',
      teamId: 'horizon',
      teamName: 'Horizon Squad',
      managerId: null,
      managerName: null,
      resolvedIssueKeys: ['PROJ-1'],
      avgResolutionDays: 3,
      topLabels: [],
      topComponents: [],
      lastResolvedAt: ISO,
    }),
  })
  return { storage, client }
}

describe('clearData action', () => {
  it('confirm=false deletes nothing', async () => {
    const { storage } = await seededStorage()
    const handler = createClearDataHandler({ storage, transport: listTransport() })
    const out = await handler(event({ scope: 'team', teamId: 'horizon', confirm: false }))
    expect(out).toEqual({ success: false, keysCleared: 0 })
    await expect(storage.getConfig('horizon')).resolves.not.toBeNull()
  })

  it('scope=team without teamId is rejected', async () => {
    const { storage } = await seededStorage()
    const handler = createClearDataHandler({ storage, transport: listTransport() })
    await expect(handler(event({ scope: 'team', confirm: true }))).rejects.toThrow()
  })

  it('scope=team clears only that team\'s keys and counts existing ones', async () => {
    const { storage } = await seededStorage()
    const handler = createClearDataHandler({ storage, transport: listTransport() })
    const out = await handler(event({ scope: 'team', teamId: 'horizon', confirm: true }))
    // config, retro, latest patterns, history, health, snapshot, issue index = 7
    expect(out).toEqual({ success: true, keysCleared: 7 })
    await expect(storage.getConfig('horizon')).resolves.toBeNull()
    await expect(storage.getSnapshot('horizon', '45')).resolves.toBeNull()
    await expect(storage.getConfig('platform')).resolves.not.toBeNull()
    await expect(storage.getTeamRegistry()).resolves.not.toBeNull()
  })

  it('scope=all clears every registered team plus org keys', async () => {
    const { storage, client } = await seededStorage()
    const handler = createClearDataHandler({ storage, transport: listTransport() })
    const out = await handler(event({ scope: 'all', confirm: true }))
    // horizon 7 + platform config 1 + resolver index 1 + registry 1 = 10
    expect(out).toEqual({ success: true, keysCleared: 10 })
    expect(client.data.size).toBe(0)
  })
})
