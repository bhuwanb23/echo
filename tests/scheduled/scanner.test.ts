import { describe, expect, it } from 'vitest'

import { createForgeStorage } from '../../src/storage/forgeStorage.js'
import type { ForgeStorage } from '../../src/storage/forgeStorage.js'
import {
  createScannerHandler,
  latestClosedSprintWithinWindow,
  SCANNER_WINDOW_MS,
} from '../../src/scheduled/scanner.js'
import type { Sprint } from '../../src/api/jiraAgile.js'
import { createDefaultTeamConfig } from '../../src/types/index.js'

import { FakeStorageClient, FakeTransport, jsonResponse } from '../api/fakes.js'
import { ISO, validSnapshot } from '../types/fixtures.js'

const NOW_MS = Date.parse(ISO)
const RECENT_COMPLETE = '2026-12-15T08:00:00.000Z' // 1h before now → in window
const OLD_COMPLETE = '2026-12-12T08:00:00.000Z' // 3 days before now → out of window

function sprint(overrides: Partial<Sprint> = {}): Sprint {
  return {
    id: 45,
    name: 'Sprint 45',
    state: 'closed',
    startDate: '2026-12-01T09:00:00.000Z',
    endDate: '2026-12-15T09:00:00.000Z',
    completeDate: RECENT_COMPLETE,
    boardId: 7,
    ...overrides,
  }
}

/** Scripted transport: board 7 serves sprint 45 (one Done issue); boards in
 * `failBoards` throw on the sprint list. Everything else mirrors the
 * Phase 4 snapshot-test scripting. */
function makeTransport(options: { completeDate?: string; failBoards?: ReadonlySet<number> } = {}): FakeTransport {
  const completeDate = options.completeDate ?? RECENT_COMPLETE
  const failBoards = options.failBoards ?? new Set<number>()
  const sprint45 = { ...sprint(), completeDate }
  return new FakeTransport({
    jira: async (path) => {
      if (path.includes('/changelog')) {
        return jsonResponse({
          values: [
            {
              created: '2026-11-30T10:00:00.000Z',
              author: { accountId: 'acc-1' },
              items: [{ field: 'Sprint', fromString: null, toString: 'Sprint 45' }],
            },
            {
              created: '2026-12-02T09:00:00.000Z',
              author: { accountId: 'acc-1' },
              items: [{ field: 'status', fromString: 'In Progress', toString: 'Done' }],
            },
          ],
        })
      }
      if (path.includes('/sprint/45/issue')) {
        return jsonResponse({
          issues: [
            {
              key: 'PROJ-1',
              fields: {
                summary: 'First',
                status: { name: 'Done' },
                assignee: { accountId: 'acc-1' },
                reporter: { accountId: 'acc-1' },
                created: '2026-11-30T09:00:00.000Z',
                labels: ['backend'],
                components: [{ name: 'API' }],
                issuelinks: [],
                comment: { total: 1 },
                customfield_10016: 3,
              },
            },
          ],
          isLast: true,
          startAt: 0,
          maxResults: 50,
        })
      }
      const boardMatch = /\/board\/(\d+)\/sprint/.exec(path)
      if (boardMatch !== null && failBoards.has(Number(boardMatch[1]))) {
        throw new Error('jira unavailable')
      }
      if (path.includes('/board/7/sprint/45')) return jsonResponse(sprint45)
      if (path.includes('/board/7/sprint')) {
        return jsonResponse({ values: [sprint45], isLast: true, startAt: 0, maxResults: 50 })
      }
      if (path.includes('/rest/api/3/user')) {
        return jsonResponse({ accountId: 'acc-1', displayName: 'Ana' })
      }
      throw new Error(`unexpected jira path ${path}`)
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
}

async function seedTeam(
  storage: ForgeStorage,
  teamId: string,
  boardId: number,
  overrides: Partial<ReturnType<typeof createDefaultTeamConfig>> = {},
): Promise<void> {
  const registry = (await storage.getTeamRegistry()) ?? []
  await storage.setTeamRegistry([...registry, { teamId, teamName: '' }])
  await storage.setConfig(teamId, { ...createDefaultTeamConfig(teamId, boardId), ...overrides })
}

function makeHandler(
  storage: ForgeStorage,
  transport: FakeTransport,
  sleeps: number[],
) {
  return createScannerHandler({
    storage,
    transport,
    nowIso: () => ISO,
    sleep: async (ms) => {
      sleeps.push(ms)
    },
  })
}

describe('latestClosedSprintWithinWindow (§5.2)', () => {
  it('picks the sprint with the latest completeDate', () => {
    const older = sprint({ id: 44, completeDate: '2026-12-14T10:00:00.000Z' })
    const newer = sprint({ id: 45, completeDate: '2026-12-15T06:00:00.000Z' })
    expect(latestClosedSprintWithinWindow([newer, older], NOW_MS)?.id).toBe(45)
  })

  it('excludes a sprint completed exactly at the 25h boundary', () => {
    const boundary = new Date(NOW_MS - SCANNER_WINDOW_MS).toISOString()
    expect(latestClosedSprintWithinWindow([sprint({ completeDate: boundary })], NOW_MS)).toBeNull()
  })

  it('includes a sprint completed 1ms inside the 25h boundary', () => {
    const inside = new Date(NOW_MS - SCANNER_WINDOW_MS + 1).toISOString()
    expect(latestClosedSprintWithinWindow([sprint({ completeDate: inside })], NOW_MS)?.id).toBe(45)
  })

  it('ignores missing/unparseable completeDate and empty lists', () => {
    expect(latestClosedSprintWithinWindow([], NOW_MS)).toBeNull()
    expect(
      latestClosedSprintWithinWindow(
        [sprint({ completeDate: null }), sprint({ id: 46, completeDate: 'not-a-date' })],
        NOW_MS,
      ),
    ).toBeNull()
  })
})

describe('sprintScanner', () => {
  it('exits early with zeroes when no teams are registered', async () => {
    const sleeps: number[] = []
    const handler = makeHandler(createForgeStorage(new FakeStorageClient()), makeTransport(), sleeps)
    const out = await handler({})
    expect(out.teamsScanned).toBe(0)
    expect(out.snapshotsCreated).toBe(0)
    expect(out.notificationsSent).toBe(0)
    expect(sleeps).toEqual([])
  })

  it('skips registered teams with no config or enabled=false', async () => {
    const storage = createForgeStorage(new FakeStorageClient())
    await storage.setTeamRegistry([
      { teamId: 'ghost', teamName: '' },
      { teamId: 'off', teamName: '' },
    ])
    await storage.setConfig('off', { ...createDefaultTeamConfig('off', 9), enabled: false })
    const sleeps: number[] = []
    const transport = makeTransport()
    const out = await makeHandler(storage, transport, sleeps)({})
    expect(out.teamsScanned).toBe(2)
    expect(out.teamsSkipped).toBe(2)
    expect(out.snapshotsCreated).toBe(0)
    expect(transport.jiraCalls).toEqual([])
    expect(sleeps).toEqual([500])
  })

  it('skips a team whose latest closed sprint is outside the 25h window', async () => {
    const storage = createForgeStorage(new FakeStorageClient())
    await seedTeam(storage, 'horizon', 7)
    const transport = makeTransport({ completeDate: OLD_COMPLETE })
    const out = await makeHandler(storage, transport, [])({})
    expect(out.teamsSkipped).toBe(1)
    expect(out.snapshotsCreated).toBe(0)
    expect(transport.jiraCalls.some((path) => path.includes('/issue'))).toBe(false)
    await expect(storage.getSnapshot('horizon', '45')).resolves.toBeNull()
  })

  it('skips a team whose snapshot already exists (no build calls)', async () => {
    const storage = createForgeStorage(new FakeStorageClient())
    await seedTeam(storage, 'horizon', 7, { scrumMasterAccountId: 'sm-1' })
    await storage.setSnapshot('horizon', '45', validSnapshot({ teamId: 'horizon', sprintId: '45' }))
    const transport = makeTransport()
    const out = await makeHandler(storage, transport, [])({})
    expect(out.teamsSkipped).toBe(1)
    expect(out.snapshotsCreated).toBe(0)
    expect(out.notificationsSent).toBe(0)
    expect(transport.jiraCalls.some((path) => path.includes('/issue'))).toBe(false)
  })

  it('happy path: snapshot + health + resolver index persisted, notification recorded', async () => {
    const storage = createForgeStorage(new FakeStorageClient())
    await seedTeam(storage, 'horizon', 7, { scrumMasterAccountId: 'sm-1' })
    const sleeps: number[] = []
    const out = await makeHandler(storage, makeTransport(), sleeps)({})
    expect(out.teamsScanned).toBe(1)
    expect(out.snapshotsCreated).toBe(1)
    expect(out.notificationsSent).toBe(1)
    expect(out.teamsSkipped).toBe(0)
    expect(sleeps).toEqual([])

    const snapshot = await storage.getSnapshot('horizon', '45')
    expect(snapshot?.sprintId).toBe('45')
    expect(snapshot?.completedIssueKeys).toEqual(['PROJ-1'])

    const health = await storage.getLatestHealth('horizon')
    expect(health?.score).toBe(100)

    const index = await storage.getResolverIndex()
    expect(Object.keys(index ?? {})).toEqual(['acc-1'])

    const status = await storage.getScannerStatus()
    expect(status).toEqual({
      lastRunAt: ISO,
      teamsProcessed: 1,
      snapshotsCreated: 1,
      patternsDetected: 0,
    })

    const record = await storage.getLatestNotification('horizon')
    expect(record?.recipientAccountId).toBe('sm-1')
    expect(record?.sprintId).toBe('45')
    expect(record?.healthScore).toBe(100)
    expect(record?.predictedCompletionRate).toBe(95) // engine clamps to [5, 95]
    expect(record?.activePatterns).toEqual([])
    expect(record?.message).toContain('sprint 45 closed for horizon')
    expect(record?.message).toContain('Health 100/100')
  })

  it('without a Scrum Master: snapshot created, notification skipped', async () => {
    const storage = createForgeStorage(new FakeStorageClient())
    await seedTeam(storage, 'horizon', 7)
    const out = await makeHandler(storage, makeTransport(), [])({})
    expect(out.snapshotsCreated).toBe(1)
    expect(out.notificationsSent).toBe(0)
    await expect(storage.getLatestNotification('horizon')).resolves.toBeNull()
    await expect(storage.getSnapshot('horizon', '45')).resolves.not.toBeNull()
  })

  it('failure isolation: a throwing team does not stop later teams', async () => {
    const storage = createForgeStorage(new FakeStorageClient())
    await seedTeam(storage, 'broken', 8)
    await seedTeam(storage, 'horizon', 7, { scrumMasterAccountId: 'sm-1' })
    const sleeps: number[] = []
    const transport = makeTransport({ failBoards: new Set([8]) })
    const out = await makeHandler(storage, transport, sleeps)({})
    expect(out.teamsScanned).toBe(2)
    expect(out.teamsSkipped).toBe(1)
    expect(out.snapshotsCreated).toBe(1)
    expect(out.notificationsSent).toBe(1)
    expect(sleeps).toEqual([500])
    await expect(storage.getSnapshot('horizon', '45')).resolves.not.toBeNull()
  })
})
