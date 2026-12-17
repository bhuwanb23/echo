import { describe, expect, it } from 'vitest'

import {
  buildResolverIndex,
  matchResolvers,
  persistResolverIndex,
} from '../../src/engine/resolverIndex.js'
import { createForgeStorage } from '../../src/storage/forgeStorage.js'
import { ResolverRecordSchema } from '../../src/types/index.js'
import type { ResolverIndex, ResolverRecord } from '../../src/types/index.js'

import { FakeStorageClient, FakeTransport, jsonResponse } from '../api/fakes.js'
import { issueDetail, sprintSeries } from '../types/fixtures.js'

const NOW = '2026-12-15T09:00:00.000Z'

function makeTransport(): FakeTransport {
  return new FakeTransport({
    jira: async (path) => {
      // getUserDisplayName: /rest/api/3/user?accountId=...
      if (path.includes('acc-2')) throw new Error('user lookup down')
      const accountId = path.match(/accountId=([^&]+)/)?.[1] ?? ''
      return jsonResponse({ accountId, displayName: 'Ana One' })
    },
    graph: async (query, variables) => {
      if (query.includes('EchoUserManager')) {
        const accountId = String(variables['accountId'] ?? '')
        if (accountId === 'acc-1') {
          return jsonResponse({
            data: { teamworkGraph_userManager: { accountId: 'mgr-1', displayName: 'Boss' } },
          })
        }
        if (accountId === 'acc-2') {
          return jsonResponse({
            data: { teamworkGraph_userManager: { accountId: 'mgr-2' } },
          })
        }
        if (accountId === 'acc-4') throw new Error('manager lookup down')
        return jsonResponse({ data: { teamworkGraph_userManager: null } })
      }
      if (query.includes('EchoTeamActiveProjects')) {
        const teamId = String(variables['teamId'] ?? '')
        if (teamId === 'billing') throw new Error('graph down')
        const projects =
          teamId === 'horizon'
            ? [{ projectKey: 'PROJ', projectName: 'Apollo' }]
            : [{ projectKey: 'CORE', projectName: null }]
        return jsonResponse({ data: { teamworkGraph_teamActiveProjects: projects } })
      }
      // user teams (attribution)
      const accountId = String(variables['accountId'] ?? '')
      const teams: Record<string, { teamId: string; teamName: string }> = {
        'acc-1': { teamId: 'horizon', teamName: 'Horizon Squad' },
        'acc-2': { teamId: 'platform', teamName: 'Platform' },
      }
      const team = teams[accountId]
      return jsonResponse({
        data: { teamworkGraph_userTeams: team === undefined ? [] : [team] },
      })
    },
  })
}

function buildSnapshots() {
  return sprintSeries(2, (i) => {
    if (i === 0) {
      return {
        issues: [
          issueDetail({
            key: 'PROJ-3',
            resolverAccountId: 'acc-1',
            completedAt: '2026-01-10T09:00:00.000Z',
            addedAt: '2026-01-05T09:00:00.000Z',
            labels: ['backend', 'zeta', 'alpha', 'mid', 'extra', 'more'],
            components: ['API'],
          }),
          issueDetail({
            key: 'PROJ-9',
            resolverAccountId: 'acc-2',
            completedAt: null,
          }),
          issueDetail({
            key: 'PROJ-8',
            resolverAccountId: 'acc-2',
            completedAt: '2026-01-10T09:00:00.000Z',
            addedAt: '2026-01-20T09:00:00.000Z',
          }),
          issueDetail({
            key: 'PROJ-7',
            resolverAccountId: 'acc-3',
            completedAt: '2026-01-12T09:00:00.000Z',
          }),
          issueDetail({ key: 'PROJ-6', resolverAccountId: null, completedAt: '2026-01-12T09:00:00.000Z' }),
        ],
        completedIssueKeys: ['PROJ-3', 'PROJ-9', 'PROJ-8', 'PROJ-6'],
      }
    }
    return {
      issues: [
        issueDetail({
          key: 'PROJ-1',
          resolverAccountId: 'acc-1',
          completedAt: '2026-01-15T09:00:00.000Z',
          addedAt: '2026-01-05T09:00:00.000Z',
          labels: ['backend', 'api'],
          components: ['API', 'DB'],
        }),
        issueDetail({
          key: 'PROJ-12',
          resolverAccountId: 'acc-4',
          completedAt: '2026-01-11T09:00:00.000Z',
          addedAt: '2026-01-05T09:00:00.000Z',
        }),
      ],
      completedIssueKeys: ['PROJ-1', 'PROJ-12'],
    }
  })
}

describe('buildResolverIndex (§3.3)', () => {
  it('aggregates resolvers with enrichment and fallbacks', async () => {
    const index = await buildResolverIndex(buildSnapshots(), { transport: makeTransport() })

    expect(Object.keys(index).sort()).toEqual(['acc-1', 'acc-2', 'acc-4'])
    const ana = index['acc-1'] as ResolverRecord
    expect(ana.displayName).toBe('Ana One')
    expect(ana.teamId).toBe('horizon')
    expect(ana.managerId).toBe('mgr-1')
    expect(ana.managerName).toBe('Boss')
    expect(ana.resolvedIssueKeys).toEqual(['PROJ-3', 'PROJ-1'])
    // (5 days + 10 days) / 2
    expect(ana.avgResolutionDays).toBeCloseTo(7.5)
    // later completion processed after the accumulator exists → max wins
    expect(ana.lastResolvedAt).toBe('2026-01-15T09:00:00.000Z')
    expect(ana.topLabels).toEqual(['backend', 'alpha', 'api', 'extra', 'mid'])
    expect(ana.topComponents).toEqual(['API', 'DB'])

    const two = index['acc-2'] as ResolverRecord
    // display-name lookup threw → accountId fallback; manager has no displayName
    expect(two.displayName).toBe('acc-2')
    expect(two.managerId).toBe('mgr-2')
    expect(two.managerName).toBeNull()
    expect(two.teamId).toBe('platform')
    // PROJ-9 skipped (completedAt null); PROJ-8 clamped days 0
    expect(two.resolvedIssueKeys).toEqual(['PROJ-8'])
    expect(two.avgResolutionDays).toBe(0)

    // acc-4: manager lookup throws → caught, manager fields null; unknown team
    const four = index['acc-4'] as ResolverRecord
    expect(four.managerId).toBeNull()
    expect(four.managerName).toBeNull()
    expect(four.teamId).toBe('unknown')
  })

  it('empty input builds an empty index (also with the default transport)', async () => {
    await expect(buildResolverIndex([], { transport: makeTransport() })).resolves.toEqual({})
    await expect(buildResolverIndex([])).resolves.toEqual({})
  })

  it('persistResolverIndex round-trips through storage', async () => {
    const index = await buildResolverIndex(buildSnapshots(), { transport: makeTransport() })
    const storage = createForgeStorage(new FakeStorageClient())
    await persistResolverIndex(storage, index)
    await expect(storage.getResolverIndex()).resolves.toEqual(index)
  })
})

const record = (overrides: Partial<ResolverRecord> = {}): ResolverRecord =>
  ResolverRecordSchema.parse({
    accountId: 'acc-1',
    displayName: 'Ana',
    teamId: 'horizon',
    teamName: 'Horizon Squad',
    managerId: null,
    managerName: null,
    resolvedIssueKeys: ['PROJ-1'],
    avgResolutionDays: 5,
    topLabels: ['backend'],
    topComponents: ['API'],
    lastResolvedAt: '2026-12-10T09:00:00.000Z',
    ...overrides,
  })

describe('matchResolvers (§3.3 scoring)', () => {
  it('scores label/component matches and recency', async () => {
    const index: ResolverIndex = { 'acc-1': record() }
    const result = await matchResolvers(
      index,
      { labels: ['backend', 'nope'], components: ['API', 'DB'] },
      { transport: makeTransport(), nowIso: NOW },
    )
    // +3 backend, +0 nope, +3 API, +0 DB, +1 recency = 7
    expect(result[0]?.score).toBe(7)
    expect(result[0]?.record.accountId).toBe('acc-1')
  })

  it('project match via key or name (+2), no match otherwise; old resolutions get no recency point', async () => {
    const index: ResolverIndex = {
      'acc-1': record({ lastResolvedAt: '2026-01-01T09:00:00.000Z' }),
    }
    const transport = makeTransport()
    await expect(
      matchResolvers(index, { projectKey: 'PROJ' }, { transport, nowIso: NOW }).then((r) => r[0]?.score),
    ).resolves.toBe(2)
    await expect(
      matchResolvers(index, { projectKey: 'Apollo' }, { transport, nowIso: NOW }).then((r) => r[0]?.score),
    ).resolves.toBe(2)
    await expect(
      matchResolvers(index, { projectKey: 'ZZZ' }, { transport, nowIso: NOW }).then((r) => r[0]?.score),
    ).resolves.toBe(0)
  })

  it('cross-team bonus only with a requesting team; project fetch failure degrades to no points', async () => {
    const index: ResolverIndex = {
      'acc-1': record({ accountId: 'acc-1', teamId: 'horizon' }),
      'acc-2': record({ accountId: 'acc-2', teamId: 'billing', avgResolutionDays: 9 }),
    }
    const transport = makeTransport()
    const result = await matchResolvers(
      index,
      { projectKey: 'PROJ' },
      { transport, nowIso: NOW, requestingTeamId: 'horizon' },
    )
    const byAccount = new Map(result.map((r) => [r.record.accountId, r.score]))
    // acc-1: project +2, recency +1 = 3 (same team → no cross bonus)
    expect(byAccount.get('acc-1')).toBe(3)
    // acc-2: billing project fetch throws → 0; recency +1, cross-team +1 = 2
    expect(byAccount.get('acc-2')).toBe(2)
    expect(result[0]?.record.accountId).toBe('acc-1')
  })

  it('ties break by avgResolutionDays then accountId; caches team projects', async () => {
    const index: ResolverIndex = {
      'acc-b': record({ accountId: 'acc-b', avgResolutionDays: 3 }),
      'acc-a': record({ accountId: 'acc-a', avgResolutionDays: 3 }),
      'acc-c': record({ accountId: 'acc-c', avgResolutionDays: 1 }),
    }
    const transport = makeTransport()
    const result = await matchResolvers(
      index,
      { labels: ['backend'], projectKey: 'PROJ' },
      { transport, nowIso: NOW },
    )
    // all score 3+2+1=6 → order by avg days (acc-c 1d), then accountId (acc-a < acc-b)
    expect(result.map((r) => r.record.accountId)).toEqual(['acc-c', 'acc-a', 'acc-b'])
    const projectCalls = transport.graphCalls.filter(
      (c) => String(c.variables['teamId']) === 'horizon',
    )
    expect(projectCalls).toHaveLength(1)
  })

  it('returns top 5 and falls back to fastest resolvers when all scores are 0', async () => {
    const index: ResolverIndex = {}
    const avgs: Record<string, number> = {
      'acc-1': 1,
      'acc-2': 2,
      'acc-3': 3,
      'acc-4': 3,
      'acc-5': 3,
      'acc-6': 9,
    }
    for (const [accountId, avg] of Object.entries(avgs)) {
      index[accountId] = record({
        accountId,
        avgResolutionDays: avg,
        lastResolvedAt: '2026-01-01T09:00:00.000Z',
      })
    }
    const result = await matchResolvers(index, {}, { nowIso: NOW })
    expect(result).toHaveLength(5)
    // no labels/project/requester, stale resolutions → all zero → fastest first
    expect(result.map((r) => r.record.accountId)).toEqual(['acc-1', 'acc-2', 'acc-3', 'acc-4', 'acc-5'])
    expect(result.every((r) => r.score === 0)).toBe(true)
  })

  it('empty index returns [] and default nowIso works', async () => {
    await expect(matchResolvers({}, { labels: ['backend'] })).resolves.toEqual([])
    const index: ResolverIndex = {
      'acc-1': record({ lastResolvedAt: '2099-01-01T09:00:00.000Z' }),
    }
    const result = await matchResolvers(index, { labels: ['backend'] })
    expect(result[0]?.score).toBe(4)
  })
})
