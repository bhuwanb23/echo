import { describe, expect, it } from 'vitest'

import { createForgeStorage } from '../../src/storage/forgeStorage.js'
import { createProjectPageMethods } from '../../src/ui/projectPage.js'
import { createDefaultTeamConfig, ResolverIndexSchema } from '../../src/types/index.js'

import { FakeStorageClient, FakeTransport, jsonResponse } from '../api/fakes.js'
import { ISO, issueDetail, validPattern, validSnapshot } from '../types/fixtures.js'

const BOARDS = [
  { id: 7, name: 'Horizon Board', type: 'scrum', location: { projectKey: 'HOR' } },
  { id: 8, name: 'Platform Board', type: 'scrum', location: { projectKey: 'PLT' } },
]

function makeTransport(): FakeTransport {
  return new FakeTransport({
    jira: async (path) => {
      if (path.includes('/rest/agile/1.0/board?') || path.endsWith('/board')) {
        return jsonResponse({ values: BOARDS, isLast: true, startAt: 0, maxResults: 50, total: 2 })
      }
      if (path.includes('/board/7/sprint') || path.includes('/board/8/sprint')) {
        return jsonResponse({
          values: [
            {
              id: 45,
              name: 'Sprint 45',
              state: 'closed',
              startDate: '2026-12-01T09:00:00.000Z',
              endDate: '2026-12-15T09:00:00.000Z',
              completeDate: '2026-12-15T10:00:00.000Z',
              boardId: 7,
            },
          ],
          isLast: true,
          startAt: 0,
          maxResults: 50,
        })
      }
      if (path.includes('/rest/api/3/user')) {
        return jsonResponse({ accountId: 'acc-1', displayName: 'Ana' })
      }
      throw new Error(`unexpected jira path ${path}`)
    },
    graph: async () =>
      jsonResponse({ data: { teamworkGraph_userTeams: [] } }),
  })
}

async function seededStorage() {
  const storage = createForgeStorage(new FakeStorageClient())
  await storage.setTeamRegistry([
    { teamId: 'horizon', teamName: 'Horizon Squad' },
    { teamId: 'platform', teamName: '' },
  ])
  await storage.setConfig('horizon', createDefaultTeamConfig('horizon', 7))
  await storage.setConfig('platform', createDefaultTeamConfig('platform', 8))
  await storage.setLatestPatterns('horizon', [
    validPattern({ patternId: 'carry-over-cascade', active: true }),
  ])
  await storage.setSnapshot('horizon', '45', validSnapshot())
  return storage
}

function methods(storage: Awaited<ReturnType<typeof seededStorage>>) {
  return createProjectPageMethods({ storage, transport: makeTransport(), nowIso: () => ISO })
}

describe('projectPage resolver getDashboard', () => {
  it('auto-resolves team from context projectKey via board match', async () => {
    const out = await methods(await seededStorage()).getDashboard({ projectKey: 'HOR' })
    expect(out.teamId).toBe('horizon')
    expect(out.teams).toEqual([
      { teamId: 'horizon', teamName: 'Horizon Squad', boardId: 7 },
      { teamId: 'platform', teamName: 'platform', boardId: 8 },
    ])
    expect(out.dashboard?.config.boardId).toBe(7)
    expect(out.dashboard?.patterns.map((pattern) => pattern.patternId)).toEqual([
      'carry-over-cascade',
    ])
    expect(out.dashboard?.velocity).toEqual([
      { sprintId: '45', sprintName: 'Sprint 45', completionRate: 0.64 },
    ])
    expect(out.dashboard?.healthScore.teamId).toBe('horizon')
    expect(out.dashboard?.forecast.predictedCompletionRate).toBeGreaterThan(0)
  })

  it('explicit teamId (switcher) wins over projectKey', async () => {
    const out = await methods(await seededStorage()).getDashboard({
      projectKey: 'HOR',
      teamId: 'platform',
    })
    expect(out.teamId).toBe('platform')
    expect(out.dashboard?.config.boardId).toBe(8)
  })

  it('returns picker payload (teamId null) when no board matches', async () => {
    const out = await methods(await seededStorage()).getDashboard({ projectKey: 'XXX' })
    expect(out.teamId).toBeNull()
    expect(out.dashboard).toBeNull()
    expect(out.teams.map((team) => team.teamId)).toEqual(['horizon', 'platform'])
  })

  it('returns picker payload when neither projectKey nor teamId given', async () => {
    const out = await methods(await seededStorage()).getDashboard({})
    expect(out.teamId).toBeNull()
    expect(out.dashboard).toBeNull()
  })
})

describe('projectPage resolver findResolverForPattern', () => {
  it('derives labels/components/projectKey from latest blocked issues and delegates', async () => {
    const storage = await seededStorage()
    await storage.setSnapshot(
      'horizon',
      '45',
      validSnapshot({
        issues: [
          issueDetail({
            key: 'HOR-1',
            externalBlockerTeamId: 'auth',
            labels: ['backend'],
            components: ['API'],
          }),
          issueDetail({
            key: 'HOR-2',
            externalBlockerTeamId: 'auth',
            labels: ['backend', 'db'],
            components: ['API'],
          }),
        ],
      }),
    )
    await storage.setResolverIndex(
      ResolverIndexSchema.parse({
        'acc-9': {
          accountId: 'acc-9',
          displayName: 'Rae',
          teamId: 'auth',
          teamName: 'Auth Squad',
          managerId: null,
          managerName: null,
          resolvedIssueKeys: ['AUTH-1'],
          avgResolutionDays: 1.5,
          topLabels: ['backend'],
          topComponents: ['API'],
          lastResolvedAt: ISO,
        },
      }),
    )
    const out = await methods(storage).findResolverForPattern({
      teamId: 'horizon',
      patternId: 'recurring-external-blocker',
    })
    expect(out.matchStrategy).toBe('scored')
    expect(out.resolvers[0]?.record.accountId).toBe('acc-9')
    expect(out.resolvers[0]?.score).toBeGreaterThan(0)
  })

  it('rejects when the team has no config', async () => {
    const storage = createForgeStorage(new FakeStorageClient())
    const m = createProjectPageMethods({ storage, transport: makeTransport(), nowIso: () => ISO })
    await expect(
      m.findResolverForPattern({ teamId: 'ghost', patternId: 'recurring-external-blocker' }),
    ).rejects.toThrow()
  })
})

describe('projectPage resolver delegates', () => {
  it('addRetroAction + compareTeams delegate to action factories', async () => {
    const storage = await seededStorage()
    const m = methods(storage)
    const added = await m.addRetroAction({
      teamId: 'horizon',
      sprintId: '45',
      patternId: 'carry-over-cascade',
      actionText: 'Split carry-over items at planning',
    })
    expect(added).toMatchObject({ success: true })
    const compared = await m.compareTeams({ teamIds: ['horizon', 'platform'] })
    // worst-first: horizon has an active critical pattern, platform is clean
    expect(compared).toMatchObject({
      comparison: [{ teamId: 'horizon' }, { teamId: 'platform' }],
    })
  })
})
