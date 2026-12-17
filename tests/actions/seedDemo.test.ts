import { describe, expect, it } from 'vitest'

import { createSeedDemoDataHandler } from '../../src/actions/seedDemo.js'
import { matchResolvers } from '../../src/engine/resolverIndex.js'
import { createForgeStorage } from '../../src/storage/forgeStorage.js'
import type { PatternSeverity, PatternType } from '../../src/types/index.js'

import { FakeStorageClient, FakeTransport } from '../api/fakes.js'
import { ISO } from '../types/fixtures.js'

/** Transport that explodes on any use: seeding must make zero API calls. */
function throwingTransport(): FakeTransport {
  const boom = async (): Promise<never> => {
    throw new Error('seeder must not call APIs')
  }
  return new FakeTransport({ jira: boom, confluence: boom, graph: boom })
}

function makeHandler(client: FakeStorageClient) {
  const transport = throwingTransport()
  const handler = createSeedDemoDataHandler({
    storage: createForgeStorage(client),
    transport,
    nowIso: () => ISO,
  })
  return { handler, transport }
}

describe('seedDemoData seeder (Phase 7)', () => {
  it('confirm=false writes nothing', async () => {
    const client = new FakeStorageClient()
    const { handler, transport } = makeHandler(client)
    const out = await handler({ payload: { confirm: false } })
    expect(out).toEqual({
      success: false,
      teamsSeeded: 0,
      sprintsSeeded: 0,
      patternsGenerated: 0,
    })
    expect(client.data.size).toBe(0)
    expect(transport.jiraCalls).toEqual([])
    expect(transport.graphCalls).toEqual([])
  })

  it('confirm=true seeds 3 teams × 8 sprints with zero API calls', async () => {
    const client = new FakeStorageClient()
    const storage = createForgeStorage(client)
    const { handler, transport } = makeHandler(client)
    const out = await handler({ payload: { confirm: true } })

    expect(out.success).toBe(true)
    expect(out.teamsSeeded).toBe(3)
    expect(out.sprintsSeeded).toBe(24)
    expect(transport.jiraCalls).toEqual([])
    expect(transport.graphCalls).toEqual([])
    expect(transport.confluenceCalls).toEqual([])

    for (const [teamId, boardId] of [
      ['horizon', 101],
      ['auth', 102],
      ['falcon', 103],
    ] as const) {
      const config = await storage.getConfig(teamId)
      expect(config?.boardId).toBe(boardId)
      for (let n = 38; n <= 45; n++) {
        await expect(storage.getSnapshot(teamId, String(n))).resolves.not.toBeNull()
        await expect(storage.getPatternHistory(teamId, String(n))).resolves.not.toBeNull()
      }
      await expect(storage.getLatestPatterns(teamId)).resolves.not.toBeNull()
      await expect(storage.getLatestHealth(teamId)).resolves.not.toBeNull()
    }

    await expect(storage.getTeamRegistry()).resolves.toEqual([
      { teamId: 'horizon', teamName: 'Horizon Squad' },
      { teamId: 'auth', teamName: 'Auth Squad' },
      { teamId: 'falcon', teamName: 'Falcon Squad' },
    ])

    const horizonLatest = (await storage.getLatestPatterns('horizon')) ?? []
    const authLatest = (await storage.getLatestPatterns('auth')) ?? []
    const falconLatest = (await storage.getLatestPatterns('falcon')) ?? []
    expect(out.patternsGenerated).toBe(
      horizonLatest.length + authLatest.length + falconLatest.length,
    )
  })

  it('real detector fires all 8 patterns on Horizon with computed severities', async () => {
    const storage = createForgeStorage(new FakeStorageClient())
    const seeded = createSeedDemoDataHandler({
      storage,
      transport: throwingTransport(),
      nowIso: () => ISO,
    })
    await seeded({ payload: { confirm: true } })

    const patterns = (await storage.getLatestPatterns('horizon')) ?? []
    const byId = new Map<PatternType, PatternSeverity>()
    for (const pattern of patterns) {
      if (!byId.has(pattern.patternId)) byId.set(pattern.patternId, pattern.severity)
    }
    expect([...byId.keys()].sort()).toEqual(
      [
        'bottleneck-person',
        'carry-over-cascade',
        'chronic-scope-injection',
        'dependency-concentration',
        'late-completion-clustering',
        'recurring-external-blocker',
        'retro-not-followed',
        'velocity-decay',
      ].sort(),
    )
    expect(byId.get('recurring-external-blocker')).toBe('critical')
    expect(byId.get('chronic-scope-injection')).toBe('critical')
    expect(byId.get('retro-not-followed')).toBe('critical')
    expect(byId.get('bottleneck-person')).toBe('critical')
    expect(byId.get('late-completion-clustering')).toBe('high')
    expect(byId.get('dependency-concentration')).toBe('high')
    // Computed deviations from §7.1 narrative (detector thresholds):
    expect(byId.get('carry-over-cascade')).toBe('high') // 5-sprint streak
    expect(byId.get('velocity-decay')).toBe('medium') // last-3 drop 7pts
  })

  it('Auth detection surfaces Dana Reyes as bottleneck', async () => {
    const storage = createForgeStorage(new FakeStorageClient())
    const handler = createSeedDemoDataHandler({
      storage,
      transport: throwingTransport(),
      nowIso: () => ISO,
    })
    await handler({ payload: { confirm: true } })
    const patterns = (await storage.getLatestPatterns('auth')) ?? []
    const bottleneck = patterns.find((pattern) => pattern.patternId === 'bottleneck-person')
    expect(bottleneck?.affectedActors).toContain('dana-001')
  })

  it('issue index links PROJ-142 carry-over and blocked Horizon issues', async () => {
    const storage = createForgeStorage(new FakeStorageClient())
    const handler = createSeedDemoDataHandler({
      storage,
      transport: throwingTransport(),
      nowIso: () => ISO,
    })
    await handler({ payload: { confirm: true } })

    const carry = await storage.getIssueIndex('PROJ-142')
    expect(carry?.patternIds).toContain('carry-over-cascade')
    expect(carry?.entries.some((entry) => entry.role === 'carryOver')).toBe(true)

    const sprint42 = await storage.getSnapshot('horizon', '42')
    const blocked = sprint42?.issues.find((issue) => issue.externalBlockerTeamId === 'auth')
    expect(blocked).toBeDefined()
    const blockedIndex = await storage.getIssueIndex(blocked?.key ?? '')
    expect(blockedIndex?.entries.some((entry) => entry.role === 'blocked')).toBe(true)
  })

  it('resolver index: Ravi Sharma ranks first for a Payments blocker', async () => {
    const storage = createForgeStorage(new FakeStorageClient())
    const handler = createSeedDemoDataHandler({
      storage,
      transport: throwingTransport(),
      nowIso: () => ISO,
    })
    await handler({ payload: { confirm: true } })

    const index = await storage.getResolverIndex()
    expect(Object.keys(index ?? {})).toHaveLength(10)
    expect(index?.['ravi-001']?.avgResolutionDays).toBe(1.2)
    expect(index?.['ravi-001']?.resolvedIssueKeys).toHaveLength(3)

    const matches = await matchResolvers(
      index ?? {},
      {
        labels: ['payments'],
        components: ['Payments API'],
        projectKey: 'FALC',
        blockerTeamId: 'payments',
      },
      { requestingTeamId: 'horizon', nowIso: ISO },
    )
    expect(matches[0]?.record.accountId).toBe('ravi-001')
    expect(matches[0]?.score).toBeGreaterThan(0)
  })

  it('horizon retro action is stored for Sprint 43 / Pattern 1', async () => {
    const storage = createForgeStorage(new FakeStorageClient())
    const handler = createSeedDemoDataHandler({
      storage,
      transport: throwingTransport(),
      nowIso: () => ISO,
    })
    await handler({ payload: { confirm: true } })
    const retro = (await storage.getRetroActions('horizon')) ?? []
    expect(retro).toHaveLength(1)
    expect(retro[0]?.sprintId).toBe('43')
    expect(retro[0]?.patternId).toBe('recurring-external-blocker')
    expect(retro[0]?.resolvedAt).toBeNull()
  })

  it('re-seeding is idempotent (same counts, same stored payloads)', async () => {
    const client = new FakeStorageClient()
    const storage = createForgeStorage(client)
    const handler = createSeedDemoDataHandler({
      storage,
      transport: throwingTransport(),
      nowIso: () => ISO,
    })
    const first = await handler({ payload: { confirm: true } })
    const snapshotBefore = await storage.getSnapshot('horizon', '42')
    const patternsBefore = await storage.getLatestPatterns('horizon')
    const sizeBefore = client.data.size

    const second = await handler({ payload: { confirm: true } })
    expect(second).toEqual(first)
    expect(client.data.size).toBe(sizeBefore)
    await expect(storage.getSnapshot('horizon', '42')).resolves.toEqual(snapshotBefore)
    await expect(storage.getLatestPatterns('horizon')).resolves.toEqual(patternsBefore)
    const registry = (await storage.getTeamRegistry()) ?? []
    expect(registry).toHaveLength(3)
  })
})
