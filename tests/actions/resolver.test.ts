import { describe, expect, it } from 'vitest'

import { createFindResolverHandler } from '../../src/actions/resolver.js'
import { createForgeStorage } from '../../src/storage/forgeStorage.js'
import { ResolverRecordSchema } from '../../src/types/index.js'
import type { HandlerEvent, ResolverRecord } from '../../src/types/index.js'
import { createDefaultTeamConfig } from '../../src/types/index.js'

import { FakeStorageClient, FakeTransport, jsonResponse } from '../api/fakes.js'
import { ISO, validSnapshot } from '../types/fixtures.js'

const event = (payload: Record<string, unknown>): HandlerEvent => ({ payload })
const clock = () => ISO

function record(overrides: Partial<ResolverRecord> = {}): ResolverRecord {
  return ResolverRecordSchema.parse({
    accountId: 'acc-1',
    displayName: 'Ana',
    teamId: 'horizon',
    teamName: 'Horizon Squad',
    managerId: 'mgr-old',
    managerName: 'Old Boss',
    resolvedIssueKeys: ['PROJ-1'],
    avgResolutionDays: 4,
    topLabels: ['backend'],
    topComponents: ['API'],
    lastResolvedAt: '2026-12-10T09:00:00.000Z',
    ...overrides,
  })
}

function graphTransport(manager: 'refresh' | 'throw' = 'refresh'): FakeTransport {
  return new FakeTransport({
    jira: async () => jsonResponse({ accountId: 'acc-1', displayName: 'Ana' }),
    graph: async (query) => {
      if (query.includes('EchoUserManager')) {
        if (manager === 'throw') throw new Error('manager down')
        return jsonResponse({
          data: {
            teamworkGraph_userManager: { accountId: 'mgr-new', displayName: 'New Boss' },
          },
        })
      }
      if (query.includes('EchoTeamActiveProjects')) {
        return jsonResponse({
          data: { teamworkGraph_teamActiveProjects: [{ projectKey: 'PROJ', projectName: 'Apollo' }] },
        })
      }
      if (query.includes('/board/')) throw new Error('unreachable')
      return jsonResponse({
        data: { teamworkGraph_userTeams: [{ teamId: 'horizon', teamName: 'Horizon Squad' }] },
      })
    },
  })
}

describe('findResolver action', () => {
  it('scored match with top-result manager refresh', async () => {
    const storage = createForgeStorage(new FakeStorageClient())
    await storage.setResolverIndex({ 'acc-1': record() })
    const handler = createFindResolverHandler({ storage, transport: graphTransport(), nowIso: clock })
    const out = await handler(
      event({ labels: ['backend'], requestingTeamId: 'platform' }),
    )
    expect(out.matchStrategy).toBe('scored')
    expect(out.resolvers[0]?.record.accountId).toBe('acc-1')
    expect(out.resolvers[0]?.record.managerId).toBe('mgr-new')
    expect(out.resolvers[0]?.record.managerName).toBe('New Boss')
    // label 3 + recency 1 + cross-team 1 = 5
    expect(out.resolvers[0]?.score).toBe(5)
  })

  it('manager refresh failure keeps the stored manager', async () => {
    const storage = createForgeStorage(new FakeStorageClient())
    await storage.setResolverIndex({ 'acc-1': record() })
    const handler = createFindResolverHandler({
      storage,
      transport: graphTransport('throw'),
      nowIso: clock,
    })
    const out = await handler(event({ labels: 'backend', requestingTeamId: 'horizon' }))
    expect(out.resolvers[0]?.record.managerId).toBe('mgr-old')
  })

  it('zero scores report the fallback strategy', async () => {
    const storage = createForgeStorage(new FakeStorageClient())
    await storage.setResolverIndex({
      'acc-1': record({ lastResolvedAt: '2026-01-01T09:00:00.000Z' }),
    })
    const handler = createFindResolverHandler({ storage, transport: graphTransport(), nowIso: clock })
    const out = await handler(event({ requestingTeamId: 'horizon' }))
    expect(out.matchStrategy).toBe('fallback')
    expect(out.resolvers[0]?.score).toBe(0)
  })

  it('lazily rebuilds and persists the index when absent', async () => {
    const storage = createForgeStorage(new FakeStorageClient())
    await storage.setConfig('horizon', createDefaultTeamConfig('horizon', 7))
    await storage.setTeamRegistry([{ teamId: 'horizon', teamName: 'Horizon Squad' }])
    await storage.setSnapshot('horizon', '45', validSnapshot())

    const transport = new FakeTransport({
      jira: async (path) => {
        if (path.includes('/board/7/sprint')) {
          return jsonResponse({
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
          })
        }
        return jsonResponse({ accountId: 'acc-1', displayName: 'Ana' })
      },
      graph: async (query) => {
        if (query.includes('EchoUserManager')) {
          return jsonResponse({
            data: { teamworkGraph_userManager: { accountId: 'mgr-1', displayName: 'Boss' } },
          })
        }
        return jsonResponse({
          data: { teamworkGraph_userTeams: [{ teamId: 'horizon', teamName: 'Horizon Squad' }] },
        })
      },
    })

    const handler = createFindResolverHandler({ storage, transport, nowIso: clock })
    const out = await handler(
      event({ labels: ['backend'], requestingTeamId: 'platform' }),
    )
    expect(out.matchStrategy).toBe('scored')
    expect(out.resolvers[0]?.record.accountId).toBe('acc-1')
    const persisted = await storage.getResolverIndex()
    expect(Object.keys(persisted ?? {})).toEqual(['acc-1'])
    expect(persisted?.['acc-1']?.managerId).toBe('mgr-1')
  })
})
