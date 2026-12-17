import { describe, expect, it } from 'vitest'
import { z } from 'zod'

import {
  getPageContributors,
  getTeamActiveProjects,
  getTeamUsers,
  getUserAssignedWorkItems,
  getUserCreatedContent,
  getUserManager,
  getUserTeams,
  normalizeConnection,
  paginateGraphQuery,
  resolveTeamAttribution,
} from '../../src/api/teamworkGraph.js'

import { ApiError } from '../../src/utils/errors.js'

import { FakeTransport, jsonResponse } from './fakes.js'

const teamNode = (id: string, name: string) => ({ node: { teamId: id, teamName: name, teamType: 'team-based' }, cursor: `c-${id}` })

describe('normalizeConnection', () => {
  const schema = z.object({ id: z.string() })

  it('handles plain arrays', () => {
    const page = normalizeConnection([{ id: '1' }], schema)
    expect(page.items).toEqual([{ id: '1' }])
    expect(page.hasNextPage).toBe(false)
  })

  it('handles connection edges + pageInfo with last-edge cursor fallback', () => {
    const page = normalizeConnection(
      { edges: [{ node: { id: '1' }, cursor: 'cur1' }], pageInfo: { hasNextPage: true } },
      schema,
    )
    expect(page.items).toEqual([{ id: '1' }])
    expect(page.endCursor).toBe('cur1')
    expect(page.hasNextPage).toBe(true)
  })

  it('handles single objects and junk', () => {
    expect(normalizeConnection({ id: '9' }, schema).items).toEqual([{ id: '9' }])
    expect(normalizeConnection(null, schema).items).toEqual([])
    expect(normalizeConnection('nope', schema).items).toEqual([])
  })
})

describe('paginateGraphQuery', () => {
  it('loops with after cursor until hasNextPage=false', async () => {
    const transport = new FakeTransport({
      graph: async (_query, variables) =>
        variables['after'] === undefined
          ? jsonResponse({
              data: {
                field: {
                  edges: [{ node: { id: '1' }, cursor: 'c1' }],
                  pageInfo: { hasNextPage: true, endCursor: 'c1' },
                },
              },
            })
          : jsonResponse({
              data: {
                field: {
                  edges: [{ node: { id: '2' }, cursor: 'c2' }],
                  pageInfo: { hasNextPage: false, endCursor: 'c2' },
                },
              },
            }),
    })
    const seen: string[] = []
    const items = await paginateGraphQuery(
      'query X',
      {},
      (data) => {
        const page = normalizeConnection(data['field'], z.object({ id: z.string() }))
        seen.push(...page.items.map((i) => i.id))
        return page
      },
      transport,
    )
    expect(items.map((i) => i.id)).toEqual(['1', '2'])
    expect(seen).toEqual(['1', '2'])
    expect(transport.graphCalls[1]?.variables['after']).toBe('c1')
  })
})

describe('query functions', () => {
  it('getUserTeams maps connection nodes (incl. id/name fallbacks)', async () => {
    const transport = new FakeTransport({
      graph: async () =>
        jsonResponse({
          data: {
            teamworkGraph_userTeams: {
              edges: [teamNode('auth', 'Auth Squad'), { node: { id: 'legacy', name: 'Legacy' }, cursor: 'c2' }],
              pageInfo: { hasNextPage: false },
            },
          },
        }),
    })
    const teams = await getUserTeams('acc-1', transport)
    expect(teams[0]).toEqual({ teamId: 'auth', teamName: 'Auth Squad', teamType: 'team-based' })
    expect(teams[1]?.teamId).toBe('legacy')
  })

  it('getTeamUsers drops unmappable rows', async () => {
    const transport = new FakeTransport({
      graph: async () =>
        jsonResponse({
          data: {
            teamworkGraph_teamUsers: [
              { accountId: 'a1', displayName: 'Dana' },
              { displayName: 'No ID' },
            ],
          },
        }),
    })
    await expect(getTeamUsers('auth', transport)).resolves.toEqual([
      { accountId: 'a1', displayName: 'Dana' },
    ])
  })

  it('getUserManager returns first user or null', async () => {
    const withManager = new FakeTransport({
      graph: async () =>
        jsonResponse({
          data: { teamworkGraph_userManager: { accountId: 'm1', displayName: 'Priya' } },
        }),
    })
    await expect(getUserManager('a1', withManager)).resolves.toEqual({
      accountId: 'm1',
      displayName: 'Priya',
    })
    const none = new FakeTransport({
      graph: async () => jsonResponse({ data: { teamworkGraph_userManager: null } }),
    })
    await expect(getUserManager('a1', none)).resolves.toBeNull()
  })
})

describe('resolveTeamAttribution (§2.2 — never throws)', () => {
  it('uses first team; empty or failure → Unknown Team', async () => {
    const ok = new FakeTransport({
      graph: async () =>
        jsonResponse({ data: { teamworkGraph_userTeams: [teamNode('auth', 'Auth Squad')] } }),
    })
    await expect(resolveTeamAttribution('acc-1', ok)).resolves.toEqual({
      teamId: 'auth',
      teamName: 'Auth Squad',
    })

    const empty = new FakeTransport({
      graph: async () => jsonResponse({ data: { teamworkGraph_userTeams: [] } }),
    })
    await expect(resolveTeamAttribution('acc-1', empty)).resolves.toEqual({
      teamId: 'unknown',
      teamName: 'Unknown Team',
    })

    const failing = new FakeTransport({
      graph: async () => {
        throw new Error('graph down')
      },
    })
    await expect(resolveTeamAttribution('acc-1', failing)).resolves.toEqual({
      teamId: 'unknown',
      teamName: 'Unknown Team',
    })
  })
})

describe('remaining curated queries', () => {
  it('getTeamActiveProjects: maps id/name with key fallback, drops id-less rows', async () => {
    const transport = new FakeTransport({
      graph: async () =>
        jsonResponse({
          data: {
            teamworkGraph_teamActiveProjects: [
              { id: 'p1', name: 'Apollo' },
              { key: 'BUILD' },
              { title: 'No ids at all' },
            ],
          },
        }),
    })
    await expect(getTeamActiveProjects('t1', transport)).resolves.toEqual([
      { projectKey: 'p1', projectName: 'Apollo' },
      { projectKey: 'BUILD', projectName: null },
    ])
  })

  it('getUserAssignedWorkItems passes normalized items through', async () => {
    const transport = new FakeTransport({
      graph: async () =>
        jsonResponse({
          data: {
            atlassianUserAssignedJiraWorkItems: [{ key: 'ENG-1', summary: 'Fix it' }],
          },
        }),
    })
    await expect(getUserAssignedWorkItems('a1', transport)).resolves.toEqual([
      { key: 'ENG-1', summary: 'Fix it' },
    ])
  })

  it('getUserCreatedContent passes normalized items through', async () => {
    const transport = new FakeTransport({
      graph: async () =>
        jsonResponse({
          data: { atlassianUserContent: [{ id: 'c1', type: 'page', title: 'Spec' }] },
        }),
    })
    await expect(getUserCreatedContent('a1', transport)).resolves.toEqual([
      { id: 'c1', type: 'page', title: 'Spec' },
    ])
  })

  it('getPageContributors returns accountIds only', async () => {
    const transport = new FakeTransport({
      graph: async () =>
        jsonResponse({
          data: {
            confluencePageContributors: [
              { accountId: 'u1', displayName: 'Ana' },
              { displayName: 'No account id' },
            ],
          },
        }),
    })
    await expect(getPageContributors('page-1', transport)).resolves.toEqual(['u1'])
  })

  it('getTeamUsers: displayName falls back to accountId; id-less rows dropped', async () => {
    const transport = new FakeTransport({
      graph: async () =>
        jsonResponse({
          data: {
            teamworkGraph_teamUsers: [
              { accountId: 'u9' },
              { id: 'u10', name: 'Kai' },
              { displayName: 'Ghost' },
            ],
          },
        }),
    })
    await expect(getTeamUsers('t1', transport)).resolves.toEqual([
      { accountId: 'u9', displayName: null },
      { accountId: 'u10', displayName: 'Kai' },
    ])
  })

  it('getUserTeams: name/id fall back to each other', async () => {
    const transport = new FakeTransport({
      graph: async () =>
        jsonResponse({
          data: {
            teamworkGraph_userTeams: [{ teamId: 'only-id' }, { teamName: 'Only Name' }],
          },
        }),
    })
    await expect(getUserTeams('a1', transport)).resolves.toEqual([
      { teamId: 'only-id', teamName: 'Unknown Team', teamType: null },
      { teamId: 'unknown', teamName: 'Only Name', teamType: null },
    ])
  })

  it('GraphQL errors array → ApiError carrying the errors in context', async () => {
    const transport = new FakeTransport({
      graph: async () => jsonResponse({ data: null, errors: [{ message: 'bad query' }] }),
    })
    const err: unknown = await getUserTeams('a1', transport).catch((e: unknown) => e)
    expect(err).toBeInstanceOf(ApiError)
    expect((err as ApiError).context?.['errors']).toEqual([{ message: 'bad query' }])
  })
})
