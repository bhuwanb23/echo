import { describe, expect, it } from 'vitest'

import { createSnapshotSprintHandler } from '../../src/actions/snapshot.js'
import { createForgeStorage } from '../../src/storage/forgeStorage.js'
import type { HandlerEvent } from '../../src/types/index.js'

import { FakeStorageClient, FakeTransport, jsonResponse } from '../api/fakes.js'
import { ISO } from '../types/fixtures.js'

const SPRINT = {
  id: 45,
  name: 'Sprint 45',
  state: 'closed',
  startDate: '2026-12-01T09:00:00.000Z',
  endDate: '2026-12-15T09:00:00.000Z',
  completeDate: '2026-12-15T10:00:00.000Z',
  boardId: 7,
}

function makeTransport(): FakeTransport {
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
      if (path.includes('/board/7/sprint/45')) return jsonResponse(SPRINT)
      if (path.includes('/board/7/sprint')) {
        return jsonResponse({
          values: [SPRINT],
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
    graph: async (query, variables) => {
      if (query.includes('EchoUserManager')) {
        return jsonResponse({
          data: { teamworkGraph_userManager: { accountId: 'mgr-1', displayName: 'Boss' } },
        })
      }
      void variables
      return jsonResponse({
        data: {
          teamworkGraph_userTeams: [{ teamId: 'horizon', teamName: 'Horizon Squad' }],
        },
      })
    },
  })
}

const event = (payload: Record<string, unknown>): HandlerEvent => ({ payload })

describe('snapshotSprint action', () => {
  it('builds + persists snapshot, config, registry, patterns and resolver index', async () => {
    const client = new FakeStorageClient()
    const storage = createForgeStorage(client)
    const handler = createSnapshotSprintHandler({
      storage,
      transport: makeTransport(),
      nowIso: () => ISO,
    })

    const out = await handler(event({ boardId: 7, sprintId: 45, teamId: 'horizon' }))
    expect(out.success).toBe(true)
    expect(out.snapshot.sprintId).toBe('45')
    expect(out.snapshot.completedIssueKeys).toEqual(['PROJ-1'])
    expect(out.snapshot.issues[0]?.resolverAccountId).toBe('acc-1')

    await expect(storage.getSnapshot('horizon', '45')).resolves.toEqual(out.snapshot)
    const config = await storage.getConfig('horizon')
    expect(config?.boardId).toBe(7)
    expect(config?.velocityMetric).toBe('count')

    await expect(storage.getTeamRegistry()).resolves.toEqual([
      { teamId: 'horizon', teamName: 'horizon' },
    ])
    // detection ran over the window and persisted latest + history
    await expect(storage.getLatestPatterns('horizon')).resolves.toEqual([])
    await expect(storage.getPatternHistory('horizon', '45')).resolves.toEqual([])

    // resolver index rebuilt from the stored snapshot
    const index = await storage.getResolverIndex()
    expect(Object.keys(index ?? {})).toEqual(['acc-1'])
    expect(index?.['acc-1']?.displayName).toBe('Ana')
    expect(index?.['acc-1']?.managerId).toBe('mgr-1')
    expect(index?.['acc-1']?.teamId).toBe('horizon')
  })

  it('rejects invalid payloads', async () => {
    const handler = createSnapshotSprintHandler({
      storage: createForgeStorage(new FakeStorageClient()),
      transport: makeTransport(),
      nowIso: () => ISO,
    })
    await expect(handler(event({ boardId: '7', sprintId: 45, teamId: 'horizon' }))).rejects.toThrow()
    await expect(handler(event({ boardId: 7, sprintId: 45 }))).rejects.toThrow()
  })

  it('resolver rebuild failure does not fail the snapshot', async () => {
    const client = new FakeStorageClient()
    const baseSet = client.set
    client.set = async (key, value) => {
      if (key === 'echo:org:resolver-index') throw new Error('kvs write down')
      return baseSet(key, value)
    }
    const storage = createForgeStorage(client)
    const handler = createSnapshotSprintHandler({
      storage,
      transport: makeTransport(),
      nowIso: () => ISO,
    })
    const out = await handler(event({ boardId: 7, sprintId: 45, teamId: 'horizon' }))
    expect(out.success).toBe(true)
    expect(out.snapshot.sprintId).toBe('45')
    await expect(storage.getSnapshot('horizon', '45')).resolves.toEqual(out.snapshot)
    await expect(storage.getResolverIndex()).resolves.toBeNull()
  })
})
