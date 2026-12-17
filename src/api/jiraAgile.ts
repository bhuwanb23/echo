import { z } from 'zod'

import {
  defaultForgeTransport,
  getJsonParsed,
  paginateJira,
} from './transport.js'
import type { ForgeTransport, JiraPage } from './transport.js'

/** Jira Agile REST client (Phase 2 §2.1). All responses Zod-parsed at the boundary. */

export const BoardSchema = z.object({
  id: z.number(),
  name: z.string(),
  type: z.string().optional(),
  location: z
    .object({ projectKey: z.string().optional() })
    .nullish()
    .transform((v) => v ?? {}),
})
export type Board = z.infer<typeof BoardSchema>

export const SprintStateSchema = z.enum(['active', 'closed', 'future'])
export type SprintState = z.infer<typeof SprintStateSchema>

export const SprintSchema = z.object({
  id: z.number(),
  name: z.string(),
  state: z.string(),
  startDate: z.string().nullish(),
  endDate: z.string().nullish(),
  completeDate: z.string().nullish(),
  boardId: z.number().optional(),
})
export type Sprint = z.infer<typeof SprintSchema>

const AccountSchema = z.object({
  accountId: z.string(),
  displayName: z.string().optional(),
})

const LinkedIssueRefSchema = z.looseObject({
  type: z.object({ name: z.string().optional() }).nullish(),
  inwardIssue: z.object({ key: z.string() }).nullish(),
  outwardIssue: z.object({ key: z.string() }).nullish(),
})

export const SprintIssueSchema = z.object({
  key: z.string(),
  fields: z.looseObject({
    summary: z.string().optional(),
    status: z.object({ name: z.string().optional() }).nullish(),
    assignee: AccountSchema.nullable().nullish(),
    reporter: AccountSchema.nullable().nullish(),
    created: z.string().optional(),
    updated: z.string().optional(),
    resolutiondate: z.string().nullable().nullish(),
    labels: z.array(z.string()).optional(),
    components: z.array(z.object({ name: z.string().optional() })).optional(),
    issuelinks: z.array(LinkedIssueRefSchema).optional(),
    comment: z.object({ total: z.number().optional() }).nullish(),
    // Story-points custom field id is instance-configured; assumption flagged Day-1.
    customfield_10016: z.number().nullable().optional(),
  }),
})
export type SprintIssue = z.infer<typeof SprintIssueSchema>

const BoardPageSchema = z.object({
  values: z.array(BoardSchema),
  isLast: z.boolean(),
  startAt: z.number(),
  maxResults: z.number(),
  total: z.number().optional(),
})

const SprintPageSchema = z.object({
  values: z.array(SprintSchema),
  isLast: z.boolean(),
  startAt: z.number(),
  maxResults: z.number(),
  total: z.number().optional(),
})

const SprintIssuesPageSchema = z.object({
  issues: z.array(SprintIssueSchema),
  isLast: z.boolean(),
  startAt: z.number(),
  maxResults: z.number(),
  total: z.number().optional(),
})

const toPage = <T,>(page: {
  startAt: number
  maxResults: number
  isLast: boolean
  total?: number | undefined
}, items: T[]): JiraPage<T> => ({
  items,
  isLast: page.isLast,
  startAt: page.startAt,
  maxResults: page.maxResults,
  ...(page.total !== undefined ? { total: page.total } : {}),
})

export async function listBoards(
  transport: ForgeTransport = defaultForgeTransport,
): Promise<Board[]> {
  return paginateJira(async (startAt, maxResults) => {
    const path = `/rest/agile/1.0/board?startAt=${startAt}&maxResults=${maxResults}`
    const page = await getJsonParsed(BoardPageSchema, transport, 'jira', path)
    return toPage(page, page.values)
  })
}

export interface ListSprintsOptions {
  state?: SprintState
}

export async function listSprints(
  boardId: number,
  options: ListSprintsOptions = {},
  transport: ForgeTransport = defaultForgeTransport,
): Promise<Sprint[]> {
  return paginateJira(async (startAt, maxResults) => {
    const stateParam = options.state !== undefined ? `state=${options.state}&` : ''
    const path =
      `/rest/agile/1.0/board/${boardId}/sprint?${stateParam}` +
      `startAt=${startAt}&maxResults=${maxResults}`
    const page = await getJsonParsed(SprintPageSchema, transport, 'jira', path)
    return toPage(page, page.values)
  })
}

/** Single sprint metadata (§3.1 Step 1): dates + state for one sprint. */
export async function getSprint(
  boardId: number,
  sprintId: number,
  transport: ForgeTransport = defaultForgeTransport,
): Promise<Sprint> {
  const path = `/rest/agile/1.0/board/${boardId}/sprint/${sprintId}`
  return getJsonParsed(SprintSchema, transport, 'jira', path)
}

const SPRINT_ISSUE_FIELDS = [
  'summary',
  'status',
  'assignee',
  'reporter',
  'created',
  'updated',
  'resolutiondate',
  'labels',
  'components',
  'issuelinks',
  'comment',
  'customfield_10016',
].join(',')

export async function getSprintIssues(
  sprintId: number,
  transport: ForgeTransport = defaultForgeTransport,
): Promise<SprintIssue[]> {
  return paginateJira(async (startAt, maxResults) => {
    const path =
      `/rest/agile/1.0/sprint/${sprintId}/issue?startAt=${startAt}` +
      `&maxResults=${maxResults}&fields=${SPRINT_ISSUE_FIELDS}`
    const page = await getJsonParsed(SprintIssuesPageSchema, transport, 'jira', path)
    return toPage(page, page.issues)
  })
}
