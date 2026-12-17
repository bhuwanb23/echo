import { describe, expect, it } from 'vitest'

import { getSprint, getSprintIssues, listBoards, listSprints } from '../../src/api/jiraAgile.js'
import { ApiError } from '../../src/utils/errors.js'

import { FakeTransport, jsonResponse } from './fakes.js'

describe('listBoards', () => {
  it('paginates startAt/maxResults until isLast', async () => {
    const transport = new FakeTransport({
      jira: async (path) =>
        path.includes('startAt=0')
          ? jsonResponse({
              values: [{ id: 1, name: 'Board A', type: 'scrum', location: { projectKey: 'PROJ' } }],
              isLast: false,
              startAt: 0,
              maxResults: 1,
              total: 2,
            })
          : jsonResponse({
              values: [{ id: 2, name: 'Board B' }],
              isLast: true,
              startAt: 1,
              maxResults: 1,
              total: 2,
            }),
    })
    const boards = await listBoards(transport)
    expect(boards.map((b) => b.name)).toEqual(['Board A', 'Board B'])
    expect(boards[0]?.location.projectKey).toBe('PROJ')
    expect(boards[1]?.location).toEqual({})
    expect(transport.jiraCalls).toHaveLength(2)
  })
})

describe('listSprints', () => {
  it('passes state filter and parses sprints', async () => {
    const transport = new FakeTransport({
      jira: async (path) => {
        expect(path).toContain('state=closed')
        return jsonResponse({
          values: [
            {
              id: 45,
              name: 'Sprint 45',
              state: 'closed',
              startDate: '2026-12-01T09:00:00Z',
              endDate: '2026-12-15T09:00:00Z',
              completeDate: '2026-12-15T10:00:00Z',
            },
          ],
          isLast: true,
          startAt: 0,
          maxResults: 50,
        })
      },
    })
    const sprints = await listSprints(7, { state: 'closed' }, transport)
    expect(sprints[0]?.id).toBe(45)
    expect(transport.jiraCalls[0]).toContain('/board/7/sprint')
  })
})

describe('getSprint', () => {
  it('fetches one sprint by board + sprint id', async () => {
    const transport = new FakeTransport({
      jira: async (path) => {
        expect(path).toBe('/rest/agile/1.0/board/7/sprint/45')
        return jsonResponse({
          id: 45,
          name: 'Sprint 45',
          state: 'closed',
          startDate: '2026-12-01T09:00:00.000Z',
          endDate: '2026-12-15T09:00:00.000Z',
          completeDate: '2026-12-15T10:00:00.000Z',
          boardId: 7,
        })
      },
    })
    const sprint = await getSprint(7, 45, transport)
    expect(sprint.name).toBe('Sprint 45')
    expect(sprint.state).toBe('closed')
    expect(sprint.completeDate).toBe('2026-12-15T10:00:00.000Z')
    expect(transport.jiraCalls).toHaveLength(1)
  })
})

describe('getSprintIssues', () => {
  it('requests needed fields with 50-per-page pagination', async () => {
    const transport = new FakeTransport({
      jira: async (path) => {
        expect(path).toContain('fields=')
        expect(path).toContain('issuelinks')
        expect(path).toContain('maxResults=50')
        return jsonResponse({
          issues: [
            {
              key: 'PROJ-1',
              fields: {
                summary: 'Example',
                status: { name: 'Done' },
                assignee: { accountId: 'acc-1', displayName: 'Dana' },
                reporter: { accountId: 'acc-2' },
                created: '2026-12-01T09:00:00.000Z',
                labels: ['backend'],
                components: [{ name: 'auth' }],
                issuelinks: [{ type: { name: 'Blocks' }, outwardIssue: { key: 'PROJ-2' } }],
                customfield_10016: 5,
              },
            },
          ],
          isLast: true,
          startAt: 0,
          maxResults: 50,
          total: 1,
        })
      },
    })
    const issues = await getSprintIssues(45, transport)
    expect(issues[0]?.key).toBe('PROJ-1')
    expect(issues[0]?.fields.customfield_10016).toBe(5)
  })

  it('schema failure surfaces ApiError with raw context', async () => {
    const transport = new FakeTransport({
      jira: async () => jsonResponse({ values: 'not-an-array', isLast: true, startAt: 0, maxResults: 50 }),
    })
    await expect(listBoards(transport)).rejects.toBeInstanceOf(ApiError)
  })
})
