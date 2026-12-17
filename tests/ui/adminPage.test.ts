import { describe, expect, it } from 'vitest'

import { createForgeStorage } from '../../src/storage/forgeStorage.js'
import { createAdminPageMethods, slugifyProjectKey } from '../../src/ui/adminPage.js'
import { createDefaultTeamConfig } from '../../src/types/index.js'

import { FakeStorageClient, FakeTransport, jsonResponse } from '../api/fakes.js'
import { ISO } from '../types/fixtures.js'

function makeTransport(): FakeTransport {
  return new FakeTransport({
    jira: async (path) => {
      if (path.includes('/rest/agile/1.0/board?startAt=')) {
        return jsonResponse({
          values: [
            { id: 7, name: 'Horizon Board', type: 'scrum', location: { projectKey: 'HOR' } },
            { id: 9, name: 'Labs', location: {} },
          ],
          isLast: true,
          startAt: 0,
          maxResults: 50,
          total: 2,
        })
      }
      if (path.includes('/sprint')) {
        return jsonResponse({ values: [], isLast: true, startAt: 0, maxResults: 50 })
      }
      throw new Error(`unexpected jira path ${path}`)
    },
    graph: async () => jsonResponse({ data: { teamworkGraph_userTeams: [] } }),
  })
}

describe('adminPage resolver', () => {
  it('listBoards maps boards with nullable type/projectKey', async () => {
    const methods = createAdminPageMethods({
      storage: createForgeStorage(new FakeStorageClient()),
      transport: makeTransport(),
      nowIso: () => ISO,
    })
    const out = await methods.listBoards()
    expect(out.boards).toEqual([
      { id: 7, name: 'Horizon Board', type: 'scrum', projectKey: 'HOR' },
      { id: 9, name: 'Labs', type: null, projectKey: null },
    ])
  })

  it('getAdminState returns registry teams with configs + scanner status', async () => {
    const storage = createForgeStorage(new FakeStorageClient())
    await storage.setTeamRegistry([{ teamId: 'horizon', teamName: 'Horizon Squad' }])
    await storage.setConfig('horizon', createDefaultTeamConfig('horizon', 7))
    await storage.setScannerStatus({
      lastRunAt: ISO,
      teamsProcessed: 3,
      snapshotsCreated: 1,
      patternsDetected: 2,
    })
    const methods = createAdminPageMethods({ storage, transport: makeTransport() })
    const out = await methods.getAdminState()
    expect(out.teams).toHaveLength(1)
    expect(out.teams[0]?.config?.boardId).toBe(7)
    expect(out.scannerStatus).toEqual({
      lastRunAt: ISO,
      teamsProcessed: 3,
      snapshotsCreated: 1,
      patternsDetected: 2,
    })
  })

  it('configureTeam derives teamId from projectKey slug and delegates', async () => {
    const storage = createForgeStorage(new FakeStorageClient())
    const methods = createAdminPageMethods({ storage, transport: makeTransport() })
    const out = await methods.configureTeam({ boardId: 7, projectKey: 'HOR', config: {} })
    expect(out).toMatchObject({ success: true, updatedConfig: { teamId: 'hor', boardId: 7 } })
    await expect(storage.getConfig('hor')).resolves.not.toBeNull()
  })

  it('configureTeam falls back to board-{id} without a projectKey', async () => {
    const storage = createForgeStorage(new FakeStorageClient())
    const methods = createAdminPageMethods({ storage, transport: makeTransport() })
    const out = await methods.configureTeam({ boardId: 9, config: { sprintLookback: 6 } })
    expect(out).toMatchObject({ updatedConfig: { teamId: 'board-9', sprintLookback: 6 } })
  })

  it('seedDemoData delegate returns the honest Phase 7 stub zeros', async () => {
    const methods = createAdminPageMethods({
      storage: createForgeStorage(new FakeStorageClient()),
      transport: makeTransport(),
    })
    await expect(methods.seedDemoData({ confirm: true })).resolves.toEqual({
      success: false,
      teamsSeeded: 0,
      sprintsSeeded: 0,
      patternsGenerated: 0,
    })
  })

  it('clearData delegate clears seeded data', async () => {
    const storage = createForgeStorage(new FakeStorageClient())
    await storage.setTeamRegistry([{ teamId: 'horizon', teamName: 'Horizon Squad' }])
    await storage.setConfig('horizon', createDefaultTeamConfig('horizon', 7))
    const methods = createAdminPageMethods({ storage, transport: makeTransport() })
    const out = await methods.clearData({ scope: 'all', confirm: true })
    expect(out).toMatchObject({ success: true })
    await expect(storage.getConfig('horizon')).resolves.toBeNull()
  })

  it('slugifyProjectKey normalizes keys', () => {
    expect(slugifyProjectKey('HOR')).toBe('hor')
    expect(slugifyProjectKey('MY PROJ_2')).toBe('my-proj-2')
    expect(slugifyProjectKey('--X--')).toBe('x')
  })
})
