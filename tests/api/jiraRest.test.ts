import { describe, expect, it } from 'vitest'

import {
  getIssueChangelog,
  getIssueDetail,
  getUserDisplayName,
} from '../../src/api/jiraRest.js'

import { FakeTransport, jsonResponse } from './fakes.js'

describe('getIssueChangelog', () => {
  it('parses sparse changelog items with nullable fields', async () => {
    const transport = new FakeTransport({
      jira: async (path) => {
        expect(path).toBe('/rest/api/3/issue/PROJ-1/changelog')
        return jsonResponse({
          values: [
            {
              created: '2026-12-10T09:00:00.000Z',
              items: [
                { field: 'status', fromString: 'In Progress', toString: 'Done' },
                { field: 'assignee', fromString: null, toString: 'Dana Kim' },
              ],
            },
          ],
          total: 1,
        })
      },
    })
    const entries = await getIssueChangelog('PROJ-1', transport)
    expect(entries[0]?.items[1]?.fromString).toBeNull()
    expect(entries[0]?.items[0]?.toString).toBe('Done')
    expect(entries[0]?.author).toBeUndefined()
  })

  it('captures the changelog author when present (Phase 3 attribution)', async () => {
    const transport = new FakeTransport({
      jira: async () =>
        jsonResponse({
          values: [
            {
              created: '2026-12-05T10:00:00.000Z',
              author: { accountId: 'acc-pm', displayName: 'Priya' },
              items: [{ field: 'Sprint', fromString: null, toString: 'Sprint 45' }],
            },
            {
              created: '2026-12-06T10:00:00.000Z',
              author: {},
              items: [{ field: 'status', fromString: 'Open', toString: 'Done' }],
            },
          ],
        }),
    })
    const entries = await getIssueChangelog('PROJ-3', transport)
    expect(entries[0]?.author).toEqual({ accountId: 'acc-pm', displayName: 'Priya' })
    expect(entries[1]?.author?.accountId).toBeUndefined()
  })
})

describe('getIssueDetail', () => {
  it('parses detail with fields param', async () => {
    const transport = new FakeTransport({
      jira: async (path) => {
        expect(path).toContain('fields=summary,status')
        return jsonResponse({
          key: 'PROJ-9',
          fields: {
            summary: 'Detail',
            status: { name: 'Open' },
            assignee: null,
            labels: ['x'],
            customfield_10020: [{ id: '45', name: 'Sprint 45' }],
          },
        })
      },
    })
    const detail = await getIssueDetail('PROJ-9', ['summary', 'status'], transport)
    expect(detail.key).toBe('PROJ-9')
    expect(detail.fields.status?.name).toBe('Open')
    expect(detail.fields.assignee).toBeNull()
  })
})

describe('getUserDisplayName', () => {
  it('queries by accountId and returns displayName', async () => {
    const transport = new FakeTransport({
      jira: async (path) => {
        expect(path).toBe('/rest/api/3/user?accountId=acc-1')
        return jsonResponse({ accountId: 'acc-1', displayName: 'Dana Kim' })
      },
    })
    await expect(getUserDisplayName('acc-1', transport)).resolves.toBe('Dana Kim')
  })
})
