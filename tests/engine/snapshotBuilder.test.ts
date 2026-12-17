import { describe, expect, it } from 'vitest'

import { buildSnapshot, persistSnapshot } from '../../src/engine/snapshotBuilder.js'
import { createForgeStorage } from '../../src/storage/forgeStorage.js'
import { createDefaultTeamConfig } from '../../src/types/index.js'
import type { TeamConfig } from '../../src/types/index.js'

import { FakeStorageClient, FakeTransport, jsonResponse } from '../api/fakes.js'

const START = '2026-12-01T09:00:00.000Z'
const END = '2026-12-15T09:00:00.000Z'
const COMPLETE = '2026-12-15T10:00:00.000Z'

const MAIN_SPRINT = {
  id: 45,
  name: 'Sprint 45',
  state: 'closed',
  startDate: START,
  endDate: END,
  completeDate: COMPLETE,
  boardId: 7,
}

type RawIssue = { key: string; fields: Record<string, unknown> }

const ISSUES: RawIssue[] = [
  {
    key: 'PROJ-1',
    fields: {
      summary: 'First',
      status: { name: 'Done' },
      assignee: { accountId: 'acc-1', displayName: 'Ana' },
      reporter: { accountId: 'acc-1' },
      created: '2026-11-30T09:00:00.000Z',
      labels: ['backend'],
      components: [{ name: 'API' }],
      issuelinks: [],
      comment: { total: 3 },
      customfield_10016: 5,
    },
  },
  {
    key: 'PROJ-2',
    fields: {
      summary: 'Blocked one',
      status: { name: 'In Progress' },
      assignee: { accountId: 'acc-2' },
      reporter: { accountId: 'acc-2' },
      created: '2026-11-30T09:00:00.000Z',
      // labels intentionally absent; component without a name
      components: [{}],
      issuelinks: [{ type: { name: 'is blocked by' }, inwardIssue: { key: 'AUTH-9' } }],
      comment: null,
    },
  },
  {
    key: 'PROJ-3',
    fields: {
      summary: 'Injected done',
      status: { name: 'Done' },
      assignee: { accountId: 'acc-3' },
      reporter: { accountId: 'acc-9' },
      created: '2026-12-05T09:00:00.000Z',
      issuelinks: [{ type: { name: 'is blocked by' }, inwardIssue: { key: 'PROJ-99' } }],
      customfield_10016: null,
    },
  },
  {
    key: 'PROJ-4',
    fields: {
      status: { name: 'Done' },
      assignee: null,
      created: '2026-12-06T09:00:00.000Z',
      customfield_10016: 9,
    },
  },
  {
    key: 'PROJ-5',
    fields: {
      summary: 'Fake done',
      status: { name: 'Done' },
      assignee: { accountId: 'acc-5' },
      reporter: { accountId: 'acc-5' },
      created: '2026-11-29T09:00:00.000Z',
    },
  },
  {
    key: 'PROJ-6',
    fields: {
      summary: 'Linky',
      status: {},
      assignee: { accountId: 'acc-6' },
      reporter: { accountId: 'acc-6' },
      created: '2026-11-30T09:00:00.000Z',
      issuelinks: [
        { type: { name: 'is blocked by' } },
        { type: { name: 'blocks' }, outwardIssue: { key: 'PROJ-7' } },
        { type: { name: 'relates' } },
        { outwardIssue: { key: 'PROJ-12' } },
        { inwardIssue: { key: 'PROJ-13' } },
      ],
    },
  },
  {
    key: 'PROJ-7',
    fields: {
      summary: 'Blocked by nobody',
      status: { name: 'Open' },
      assignee: { accountId: 'acc-7' },
      reporter: { accountId: 'acc-7' },
      created: '2026-11-30T09:00:00.000Z',
      issuelinks: [{ type: { name: 'is blocked by' }, inwardIssue: { key: 'AUTH-10' } }],
    },
  },
  {
    key: 'PROJ-8',
    fields: {
      summary: 'Blocked two',
      assignee: { accountId: 'acc-8' },
      reporter: { accountId: 'acc-8' },
      created: '2026-11-30T09:00:00.000Z',
      issuelinks: [{ type: { name: 'is blocked by' }, inwardIssue: { key: 'AUTH9' } }],
    },
  },
  {
    key: 'PROJ-9',
    fields: {
      summary: 'Reporter injected',
      status: { name: 'In Progress' },
      assignee: { accountId: 'acc-9' },
      reporter: { accountId: 'acc-pm' },
      // created intentionally absent → injected
    },
  },
  { key: 'PROJ-10', fields: {} },
  {
    key: 'PROJ-12',
    fields: {
      summary: 'Blocked three',
      status: { name: 'Open' },
      assignee: { accountId: 'acc-8' },
      reporter: { accountId: 'acc-8' },
      created: '2026-11-30T09:00:00.000Z',
      issuelinks: [{ type: { name: 'is blocked by' }, inwardIssue: { key: 'AUTH-9' } }],
    },
  },
  {
    key: 'PROJ-11',
    fields: {
      summary: 'Middle done',
      status: { name: 'Done' },
      assignee: { accountId: 'acc-1' },
      reporter: { accountId: 'acc-1' },
      created: '2026-11-30T09:00:00.000Z',
      customfield_10016: 2,
    },
  },
]

const statusItem = (toString: string | null) => ({
  field: 'status',
  fromString: 'Open',
  toString,
})
const sprintItem = { field: 'Sprint', fromString: null, toString: 'Sprint 45' }

const CHANGELOGS: Record<string, unknown[]> = {
  // Intentionally unsorted: Done entry listed before the Sprint addition.
  'PROJ-1': [
    { created: '2026-12-02T09:00:00.000Z', items: [statusItem('Done')] },
    { created: '2026-12-01T12:00:00.000Z', items: [statusItem('In Progress')] },
    {
      created: '2026-11-30T10:00:00.000Z',
      author: { accountId: 'acc-1' },
      items: [sprintItem],
    },
  ],
  'PROJ-2': [
    {
      created: '2026-12-03T09:00:00.000Z',
      author: { accountId: 'acc-2' },
      items: [statusItem('In Progress')],
    },
  ],
  'PROJ-3': [
    {
      created: '2026-12-05T10:00:00.000Z',
      author: { accountId: 'acc-pm' },
      items: [sprintItem],
    },
    {
      created: '2026-12-14T09:00:00.000Z',
      author: { accountId: 'acc-3' },
      items: [statusItem('Done')],
    },
  ],
  'PROJ-4': [{ created: '2026-12-16T09:00:00.000Z', items: [statusItem('Done')] }],
  'PROJ-5': [
    { created: '2026-11-29T10:00:00.000Z', items: [sprintItem] },
    { created: '2026-12-03T09:00:00.000Z', items: [statusItem(null)] },
  ],
  'PROJ-6': [
    {
      created: '2026-12-02T09:00:00.000Z',
      items: [{ field: 'summary', fromString: 'a', toString: 'b' }],
    },
  ],
  'PROJ-7': [{ created: '2026-12-02T09:00:00.000Z', items: [] }],
  'PROJ-8': [{ created: '2026-12-02T09:00:00.000Z', items: [statusItem('Open')] }],
  'PROJ-9': [
    { created: '2026-12-06T09:00:00.000Z', author: {}, items: [sprintItem] },
  ],
  'PROJ-11': [
    {
      created: '2026-12-08T09:00:00.000Z',
      author: { accountId: 'acc-1' },
      items: [statusItem('Done')],
    },
  ],
}

const BLOCKER_ASSIGNEES: Record<string, string | null> = {
  'AUTH-9': 'acc-dana',
  AUTH9: 'acc-dana',
  'AUTH-10': null,
}

const ACCOUNT_TEAMS: Record<string, { teamId: string; teamName: string }> = {
  'acc-dana': { teamId: 'auth', teamName: 'Auth Squad' },
  'acc-pm': { teamId: 'product', teamName: 'Product Team' },
}

function makeTransport(sprintBody: Record<string, unknown> = MAIN_SPRINT): FakeTransport {
  return new FakeTransport({
    jira: async (path) => {
      if (path.includes('/changelog')) {
        const key = path.match(/issue\/([^/]+)\/changelog/)?.[1] ?? ''
        return jsonResponse({ values: CHANGELOGS[key] ?? [] })
      }
      if (path.includes('/sprint/45/issue')) {
        return jsonResponse({ issues: ISSUES, isLast: true, startAt: 0, maxResults: 50 })
      }
      if (path.includes('/board/7/sprint/45')) {
        return jsonResponse(sprintBody)
      }
      const key = path.match(/issue\/([^/?]+)/)?.[1] ?? ''
      const accountId = BLOCKER_ASSIGNEES[key]
      return jsonResponse({
        key,
        fields: { assignee: accountId === null || accountId === undefined ? null : { accountId } },
      })
    },
    graph: async (_query, variables) => {
      const accountId = String(variables['accountId'] ?? '')
      const team = ACCOUNT_TEAMS[accountId]
      return jsonResponse({
        data: { teamworkGraph_userTeams: team === undefined ? [] : [team] },
      })
    },
  })
}

function configWith(velocityMetric: TeamConfig['velocityMetric']): TeamConfig {
  return { ...createDefaultTeamConfig('horizon', 7), velocityMetric }
}

const INPUT = (config: TeamConfig) => ({
  teamId: 'horizon',
  teamName: 'Horizon Squad',
  boardId: 7,
  sprintId: 45,
  config,
})

describe('buildSnapshot (§3.1)', () => {
  it('classifies, enriches and computes metrics for a closed sprint (points velocity)', async () => {
    const transport = makeTransport()
    const snapshot = await buildSnapshot(INPUT(configWith('points')), transport)

    expect(snapshot.sprintId).toBe('45')
    expect(snapshot.sprintName).toBe('Sprint 45')
    expect(snapshot.startDate).toBe(START)
    expect(snapshot.endDate).toBe(END)
    expect(snapshot.completedAt).toBe(COMPLETE)
    expect(snapshot.plannedIssueKeys).toEqual([
      'PROJ-1',
      'PROJ-2',
      'PROJ-5',
      'PROJ-6',
      'PROJ-7',
      'PROJ-8',
      'PROJ-12',
      'PROJ-11',
    ])
    expect(snapshot.injectedIssueKeys).toEqual(['PROJ-3', 'PROJ-4', 'PROJ-9', 'PROJ-10'])
    expect(snapshot.completedIssueKeys).toEqual(['PROJ-1', 'PROJ-3', 'PROJ-11'])
    expect(snapshot.carriedOverIssueKeys).toEqual([
      'PROJ-2',
      'PROJ-4',
      'PROJ-5',
      'PROJ-6',
      'PROJ-7',
      'PROJ-8',
      'PROJ-9',
      'PROJ-10',
      'PROJ-12',
    ])
    expect(snapshot.velocity).toBe(7)
    expect(snapshot.completionRate).toBeCloseTo(3 / 8)
    expect(snapshot.completionTiming).toEqual({
      earlyCount: 1,
      middleCount: 1,
      lateCount: 1,
      latePercentage: 1 / 3,
    })
    expect(snapshot.distinctExternalBlockerTeamCount).toBe(1)

    expect(snapshot.externalBlockers).toEqual([
      {
        issueKey: 'PROJ-2',
        blockerAccountId: 'acc-dana',
        blockerTeamId: 'auth',
        blockerTeamName: 'Auth Squad',
        detectedAt: COMPLETE,
      },
      {
        issueKey: 'PROJ-8',
        blockerAccountId: 'acc-dana',
        blockerTeamId: 'auth',
        blockerTeamName: 'Auth Squad',
        detectedAt: COMPLETE,
      },
      {
        issueKey: 'PROJ-12',
        blockerAccountId: 'acc-dana',
        blockerTeamId: 'auth',
        blockerTeamName: 'Auth Squad',
        detectedAt: COMPLETE,
      },
    ])
    expect(snapshot.injectors).toEqual([
      {
        issueKey: 'PROJ-3',
        injectorAccountId: 'acc-pm',
        injectorTeamId: 'product',
        injectorTeamName: 'Product Team',
        addedAt: '2026-12-05T10:00:00.000Z',
      },
      {
        issueKey: 'PROJ-9',
        injectorAccountId: 'acc-pm',
        injectorTeamId: 'product',
        injectorTeamName: 'Product Team',
        addedAt: '2026-12-06T09:00:00.000Z',
      },
    ])

    const byKey = new Map(snapshot.issues.map((i) => [i.key, i]))
    // PROJ-1: resolver falls back to assignee (Done entry had no author)
    expect(byKey.get('PROJ-1')?.resolverAccountId).toBe('acc-1')
    expect(byKey.get('PROJ-1')?.addedAt).toBe('2026-11-30T10:00:00.000Z')
    expect(byKey.get('PROJ-1')?.labels).toEqual(['backend'])
    expect(byKey.get('PROJ-1')?.components).toEqual(['API'])
    expect(byKey.get('PROJ-1')?.statusHistory).toEqual([
      { status: 'In Progress', timestamp: '2026-12-01T12:00:00.000Z' },
      { status: 'Done', timestamp: '2026-12-02T09:00:00.000Z' },
    ])
    // PROJ-2: blocked externally; nameless component dropped; labels default
    expect(byKey.get('PROJ-2')?.externalBlockerTeamId).toBe('auth')
    expect(byKey.get('PROJ-2')?.externalBlockerAccountId).toBe('acc-dana')
    expect(byKey.get('PROJ-2')?.components).toEqual([])
    expect(byKey.get('PROJ-2')?.labels).toEqual([])
    expect(byKey.get('PROJ-2')?.addedAt).toBe('2026-11-30T09:00:00.000Z')
    // PROJ-3: same-project link is not external
    expect(byKey.get('PROJ-3')?.externalBlockerTeamId).toBeNull()
    expect(byKey.get('PROJ-3')?.resolverAccountId).toBe('acc-3')
    // PROJ-4: Done after sprint bound → not completed; summary default
    expect(byKey.get('PROJ-4')?.completedAt).toBeNull()
    expect(byKey.get('PROJ-4')?.summary).toBe('')
    expect(byKey.get('PROJ-4')?.resolverAccountId).toBeNull()
    // PROJ-5: null toString skipped in history; addedAt from Sprint entry
    expect(byKey.get('PROJ-5')?.statusHistory).toEqual([])
    expect(byKey.get('PROJ-5')?.addedAt).toBe('2026-11-29T10:00:00.000Z')
    // PROJ-6: inward/outward recorded (type '' when absent); the rest skipped
    expect(byKey.get('PROJ-6')?.linkedIssues).toEqual([
      { key: 'PROJ-7', type: 'blocks', direction: 'outward' },
      { key: 'PROJ-12', type: '', direction: 'outward' },
      { key: 'PROJ-13', type: '', direction: 'inward' },
    ])
    // PROJ-7: blocker has no assignee → no record, null fields
    expect(byKey.get('PROJ-7')?.externalBlockerAccountId).toBeNull()
    // PROJ-10: minimal issue defaults; addedAt falls back to sprint start
    expect(byKey.get('PROJ-10')?.addedAt).toBe(START)
    expect(byKey.get('PROJ-10')?.commentCount).toBe(0)

    // Attribution + blocker-detail caching: one graph call per account, one detail fetch per blocker.
    const teamCalls = transport.graphCalls.filter((c) => String(c.variables['accountId']) === 'acc-dana')
    expect(teamCalls).toHaveLength(1)
    const pmCalls = transport.graphCalls.filter((c) => String(c.variables['accountId']) === 'acc-pm')
    expect(pmCalls).toHaveLength(1)
    expect(transport.jiraCalls.filter((p) => p.includes('AUTH-9?'))).toHaveLength(1)
  })

  it('count velocity counts completed issues', async () => {
    const snapshot = await buildSnapshot(INPUT(configWith('count')), makeTransport())
    expect(snapshot.velocity).toBe(3)
  })

  it('active sprint without completeDate: nothing carries over, completedAt null', async () => {
    const transport = makeTransport({ ...MAIN_SPRINT, state: 'active', completeDate: null })
    const snapshot = await buildSnapshot(INPUT(configWith('count')), transport)
    expect(snapshot.carriedOverIssueKeys).toEqual([])
    expect(snapshot.completedAt).toBeNull()
    expect(snapshot.completedIssueKeys).toEqual(['PROJ-1', 'PROJ-3', 'PROJ-11'])
  })

  it('endDate falls back to completeDate; completeDate closes the sprint', async () => {
    const body = { ...MAIN_SPRINT, state: 'active' }
    delete (body as Record<string, unknown>)['endDate']
    const snapshot = await buildSnapshot(INPUT(configWith('count')), makeTransport(body))
    expect(snapshot.endDate).toBe(COMPLETE)
    expect(snapshot.carriedOverIssueKeys.length).toBeGreaterThan(0)
    expect(snapshot.externalBlockers[0]?.detectedAt).toBe(COMPLETE)
  })

  it('rejects when the sprint carries no usable dates', async () => {
    const transport = makeTransport({ id: 45, name: 'Sprint 45', state: 'active', boardId: 7 })
    await expect(buildSnapshot(INPUT(configWith('count')), transport)).rejects.toThrow()
  })

  it('empty sprint yields zeroed metrics', async () => {
    const transport = new FakeTransport({
      jira: async (path) => {
        if (path.includes('/sprint/45/issue')) {
          return jsonResponse({ issues: [], isLast: true, startAt: 0, maxResults: 50 })
        }
        return jsonResponse({ ...MAIN_SPRINT, state: 'active', completeDate: null })
      },
    })
    const snapshot = await buildSnapshot(INPUT(configWith('points')), transport)
    expect(snapshot.issues).toEqual([])
    expect(snapshot.completionRate).toBe(0)
    expect(snapshot.velocity).toBe(0)
    expect(snapshot.completionTiming).toEqual({
      earlyCount: 0,
      middleCount: 0,
      lateCount: 0,
      latePercentage: 0,
    })
  })

  it('all planned issues completed → completionRate 1.0; issue added at start+2d is injected (§8.5)', async () => {
    const done = (key: string, created: string): RawIssue => ({
      key,
      fields: {
        summary: key,
        status: { name: 'Done' },
        assignee: { accountId: 'acc-1' },
        reporter: { accountId: 'acc-1' },
        created,
        issuelinks: [],
        comment: { total: 0 },
        customfield_10016: 2,
      },
    })
    const issues: RawIssue[] = [
      done('DONE-1', '2026-11-30T09:00:00.000Z'),
      done('DONE-2', '2026-11-30T09:00:00.000Z'),
      // Created exactly 2 days after sprint start (2026-12-01T09:00Z) → injected.
      done('INJ-1', '2026-12-03T09:00:00.000Z'),
    ]
    const transport = new FakeTransport({
      jira: async (path) => {
        if (path.includes('/changelog')) {
          return jsonResponse({
            values: [
              {
                created: '2026-12-10T09:00:00.000Z',
                author: { accountId: 'acc-1' },
                items: [{ field: 'status', fromString: 'In Progress', toString: 'Done' }],
              },
            ],
          })
        }
        if (path.includes('/sprint/45/issue')) {
          return jsonResponse({ issues, isLast: true, startAt: 0, maxResults: 50 })
        }
        if (path.includes('/board/7/sprint/45')) return jsonResponse(MAIN_SPRINT)
        return jsonResponse({ fields: {} })
      },
      graph: async () => jsonResponse({ data: { teamworkGraph_userTeams: [] } }),
    })
    const snapshot = await buildSnapshot(INPUT(configWith('count')), transport)
    expect(snapshot.plannedIssueKeys).toEqual(['DONE-1', 'DONE-2'])
    expect(snapshot.injectedIssueKeys).toEqual(['INJ-1'])
    expect(snapshot.completedIssueKeys).toEqual(['DONE-1', 'DONE-2', 'INJ-1'])
    expect(snapshot.carriedOverIssueKeys).toEqual([])
    expect(snapshot.completionRate).toBe(1)
  })

  it('persistSnapshot writes the snapshot and a team pointer per issue', async () => {
    const snapshot = await buildSnapshot(INPUT(configWith('points')), makeTransport())
    const client = new FakeStorageClient()
    const storage = createForgeStorage(client)
    await persistSnapshot(storage, snapshot)

    await expect(storage.getSnapshot('horizon', '45')).resolves.toEqual(snapshot)
    await expect(storage.getIssueIndex('PROJ-1')).resolves.toEqual({
      patternIds: [],
      teamId: 'horizon',
      entries: [],
    })
    expect(client.data.size).toBe(1 + snapshot.issues.length)
  })
})
