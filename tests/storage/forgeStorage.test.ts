import { describe, expect, it, vi } from 'vitest'

import { createForgeStorage } from '../../src/storage/forgeStorage.js'
import type {
  IssueIndexValue,
  NotificationRecord,
  RetroAction,
} from '../../src/types/index.js'
import { createDefaultTeamConfig, HealthScoreSchema } from '../../src/types/index.js'
import { StorageError } from '../../src/utils/errors.js'

import { FakeStorageClient } from '../api/fakes.js'
import { ISO, validPattern, validSnapshot } from '../types/fixtures.js'

describe('forgeStorage wrapper (§2.4 — 14 methods)', () => {
  it('round-trips every entity through the fake client', async () => {
    const client = new FakeStorageClient()
    const storage = createForgeStorage(client)
    const snapshot = validSnapshot()
    const patterns = [validPattern()]
    const retro = [
      {
        sprintId: '44',
        patternId: null,
        actionText: 'Pre-align with Auth',
        createdAt: ISO,
        resolvedAt: null,
        linkedPageId: null,
        ownerAccountId: null,
      },
    ]
    const retroLinked: RetroAction[] = [
      {
        sprintId: '44',
        patternId: 'recurring-external-blocker',
        actionText: 'Pre-align with Auth',
        createdAt: ISO,
        resolvedAt: null,
        linkedPageId: null,
        ownerAccountId: null,
      },
    ]
    const config = createDefaultTeamConfig('horizon', 7)
    const resolverIndex = {
      'acc-dana': {
        accountId: 'acc-dana',
        displayName: 'Dana Kim',
        teamId: 'auth',
        teamName: 'Auth Squad',
        managerId: null,
        managerName: null,
        resolvedIssueKeys: ['AUTH-204'],
        avgResolutionDays: 2.6,
        topLabels: [],
        topComponents: [],
        lastResolvedAt: ISO,
      },
    }
    const issueIndex: IssueIndexValue = {
      patternIds: ['carry-over-cascade'],
      teamId: 'horizon',
      entries: [
        {
          patternId: 'carry-over-cascade' as const,
          role: 'carryOver' as const,
          sprintId: '45',
          summary: 'Carried over',
        },
      ],
    }

    await storage.setSnapshot('horizon', '45', snapshot)
    await expect(storage.getSnapshot('horizon', '45')).resolves.toEqual(snapshot)

    await storage.setLatestPatterns('horizon', patterns)
    await expect(storage.getLatestPatterns('horizon')).resolves.toEqual(patterns)

    await storage.setPatternHistory('horizon', '45', patterns)
    await expect(storage.getPatternHistory('horizon', '45')).resolves.toEqual(patterns)

    await storage.setResolverIndex(resolverIndex)
    await expect(storage.getResolverIndex()).resolves.toEqual(resolverIndex)

    await storage.setConfig('horizon', config)
    await expect(storage.getConfig('horizon')).resolves.toEqual(config)

    await storage.setIssueIndex('PROJ-142', issueIndex)
    await expect(storage.getIssueIndex('PROJ-142')).resolves.toEqual(issueIndex)

    await storage.setRetroActions('horizon', retro)
    await expect(storage.getRetroActions('horizon')).resolves.toEqual(retro)
    await storage.setRetroActions('horizon', retroLinked)
    await expect(storage.getRetroActions('horizon')).resolves.toEqual(retroLinked)

    expect(client.data.has('echo:team:horizon:sprint:45')).toBe(true)
    expect(client.data.has('echo:org:resolver-index')).toBe(true)
  })

  it('reads return null for missing keys (never throw)', async () => {
    const storage = createForgeStorage(new FakeStorageClient())
    await expect(storage.getSnapshot('nope', '1')).resolves.toBeNull()
    await expect(storage.getLatestPatterns('nope')).resolves.toBeNull()
    await expect(storage.getResolverIndex()).resolves.toBeNull()
    await expect(storage.getConfig('nope')).resolves.toBeNull()
    await expect(storage.getIssueIndex('PROJ-404')).resolves.toBeNull()
    await expect(storage.getRetroActions('nope')).resolves.toBeNull()
  })

  it('corrupt stored value → null (logged), read failures → null', async () => {
    const client = new FakeStorageClient()
    client.data.set('echo:team:horizon:sprint:45', { garbage: true })
    const storage = createForgeStorage(client)
    await expect(storage.getSnapshot('horizon', '45')).resolves.toBeNull()

    client.failGet = true
    await expect(storage.getConfig('horizon')).resolves.toBeNull()
  })

  it('invalid JSON string value → null and a structured warn is logged (§8.3)', async () => {
    const client = new FakeStorageClient()
    client.data.set('echo:team:horizon:sprint:45', '{{{not json')
    const storage = createForgeStorage(client)
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    try {
      await expect(storage.getSnapshot('horizon', '45')).resolves.toBeNull()
      expect(warn).toHaveBeenCalled()
      const lines = warn.mock.calls.map((call) => String(call[0]))
      expect(lines.some((line) => line.includes('storage value failed schema validation'))).toBe(
        true,
      )
    } finally {
      warn.mockRestore()
    }
  })

  it('write failures surface StorageError with key + operation', async () => {
    const client = new FakeStorageClient()
    client.failSet = true
    const storage = createForgeStorage(client)
    await expect(storage.setSnapshot('horizon', '45', validSnapshot())).rejects.toMatchObject({
      key: 'echo:team:horizon:sprint:45',
      operation: 'setSnapshot',
    })
    await expect(storage.setConfig('horizon', createDefaultTeamConfig('horizon', 7))).rejects.toBeInstanceOf(
      StorageError,
    )
  })

  it('non-Error client failures are stringified (read → null, write → StorageError)', async () => {
    const throwing = createForgeStorage({
      get: async () => {
        throw 'kvs exploded'
      },
      set: async () => {
        throw 42
      },
      delete: async () => {
        throw 42
      },
    })
    await expect(throwing.getSnapshot('horizon', '45')).resolves.toBeNull()
    await expect(
      throwing.setConfig('horizon', createDefaultTeamConfig('horizon', 7)),
    ).rejects.toMatchObject({
      key: 'echo:config:horizon',
      operation: 'setConfig',
      message: expect.stringContaining('42'),
    })
  })
})

describe('forgeStorage Phase 4 additions (delete / registry / health)', () => {
  it('deleteKey returns true when a value existed, false when missing', async () => {
    const client = new FakeStorageClient()
    const storage = createForgeStorage(client)
    await expect(storage.deleteKey('echo:config:horizon')).resolves.toBe(false)
    await storage.setConfig('horizon', createDefaultTeamConfig('horizon', 7))
    await expect(storage.deleteKey('echo:config:horizon')).resolves.toBe(true)
    await expect(storage.getConfig('horizon')).resolves.toBeNull()
    await expect(storage.deleteKey('echo:config:horizon')).resolves.toBe(false)
  })

  it('deleteKey failures surface StorageError with key + operation', async () => {
    const client = new FakeStorageClient()
    client.failDelete = true
    client.data.set('echo:config:horizon', { stub: true })
    const storage = createForgeStorage(client)
    await expect(storage.deleteKey('echo:config:horizon')).rejects.toMatchObject({
      key: 'echo:config:horizon',
      operation: 'deleteKey',
    })
    await expect(storage.deleteKey('echo:config:horizon')).rejects.toBeInstanceOf(StorageError)
  })

  it('team registry round-trips; corrupt value reads as null', async () => {
    const client = new FakeStorageClient()
    const storage = createForgeStorage(client)
    await expect(storage.getTeamRegistry()).resolves.toBeNull()
    const entries = [
      { teamId: 'horizon', teamName: 'Horizon Squad' },
      { teamId: 'platform', teamName: '' },
    ]
    await storage.setTeamRegistry(entries)
    await expect(storage.getTeamRegistry()).resolves.toEqual(entries)
    client.data.set('echo:org:teams', { bogus: true })
    await expect(storage.getTeamRegistry()).resolves.toBeNull()
  })

  it('latest notification round-trips; corrupt value reads as null', async () => {
    const client = new FakeStorageClient()
    const storage = createForgeStorage(client)
    await expect(storage.getLatestNotification('horizon')).resolves.toBeNull()
    const record: NotificationRecord = {
      teamId: 'horizon',
      recipientAccountId: 'sm-1',
      sprintId: '45',
      createdAt: ISO,
      healthScore: 82,
      predictedCompletionRate: 75,
      activePatterns: [{ patternId: 'velocity-decay', severity: 'high', trend: 'worsening' }],
      message: 'ECHO: sprint 45 closed for horizon. Health 82/100.',
    }
    await storage.setLatestNotification('horizon', record)
    await expect(storage.getLatestNotification('horizon')).resolves.toEqual(record)
    expect(client.data.has('echo:team:horizon:notification:latest')).toBe(true)
    client.data.set('echo:team:horizon:notification:latest', { bogus: true })
    await expect(storage.getLatestNotification('horizon')).resolves.toBeNull()
  })

  it('scanner status round-trips; corrupt value reads as null', async () => {
    const client = new FakeStorageClient()
    const storage = createForgeStorage(client)
    await expect(storage.getScannerStatus()).resolves.toBeNull()
    const status = { lastRunAt: ISO, teamsProcessed: 2, snapshotsCreated: 1, patternsDetected: 3 }
    await storage.setScannerStatus(status)
    await expect(storage.getScannerStatus()).resolves.toEqual(status)
    expect(client.data.has('echo:org:scanner-status')).toBe(true)
    client.data.set('echo:org:scanner-status', { bogus: true })
    await expect(storage.getScannerStatus()).resolves.toBeNull()
  })

  it('latest health round-trips under the health key', async () => {
    const client = new FakeStorageClient()
    const storage = createForgeStorage(client)
    const health = HealthScoreSchema.parse({
      teamId: 'horizon',
      score: 80,
      breakdown: [],
      computedAt: ISO,
    })
    await storage.setLatestHealth('horizon', health)
    await expect(storage.getLatestHealth('horizon')).resolves.toEqual(health)
    expect(client.data.has('echo:team:horizon:health:latest')).toBe(true)
  })
})
