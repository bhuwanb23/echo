import { beforeEach, describe, expect, it, vi } from 'vitest'

/**
 * Verifies the production default transport wiring against a mocked
 * `@forge/api`. Client logic itself is tested with fake transports
 * (see fakes.ts); this file only proves the default seam calls the
 * right Forge API methods with the trusted route.
 */
const mocks = vi.hoisted(() => ({
  requestJira: vi.fn(),
  requestConfluence: vi.fn(),
  requestGraph: vi.fn(),
  requestTeamworkGraph: vi.fn(),
}))

vi.mock('@forge/api', () => ({
  default: { asUser: () => mocks },
  assumeTrustedRoute: (path: string) => path,
}))

import { listBoards } from '../../src/api/jiraAgile.js'
import { defaultForgeTransport } from '../../src/api/transport.js'

const okResponse = (body: unknown) => ({
  ok: true,
  status: 200,
  statusText: 'OK',
  headers: { get: (_name: string) => null },
  json: async () => body,
})

beforeEach(() => {
  vi.clearAllMocks()
})

describe('defaultForgeTransport (@forge/api wiring)', () => {
  it('requestJira passes the trusted route + init through', async () => {
    mocks.requestJira.mockResolvedValue(okResponse({ values: [] }))
    await defaultForgeTransport.requestJira('/rest/agile/1.0/board', { method: 'GET' })
    expect(mocks.requestJira).toHaveBeenCalledWith('/rest/agile/1.0/board', { method: 'GET' })
  })

  it('requestConfluence passes the trusted route + init through', async () => {
    mocks.requestConfluence.mockResolvedValue(okResponse({}))
    await defaultForgeTransport.requestConfluence('/wiki/api/v2/pages/1', { method: 'GET' })
    expect(mocks.requestConfluence).toHaveBeenCalledWith('/wiki/api/v2/pages/1', {
      method: 'GET',
    })
  })

  it('requestGraph delegates to requestTeamworkGraph', async () => {
    mocks.requestTeamworkGraph.mockResolvedValue(okResponse({ data: {} }))
    await defaultForgeTransport.requestGraph('query Q { x }', { accountId: 'a1' })
    expect(mocks.requestTeamworkGraph).toHaveBeenCalledWith('query Q { x }', {
      accountId: 'a1',
    })
  })

  it('clients use the default transport when none is injected', async () => {
    mocks.requestJira.mockResolvedValue(
      okResponse({
        values: [{ id: 1, name: 'Team Board', type: 'scrum' }],
        isLast: true,
        startAt: 0,
        maxResults: 50,
      }),
    )
    await expect(listBoards()).resolves.toEqual([
      { id: 1, name: 'Team Board', type: 'scrum', location: {} },
    ])
    expect(mocks.requestJira).toHaveBeenCalled()
  })
})
