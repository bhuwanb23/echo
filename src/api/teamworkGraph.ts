import { z } from 'zod'

import { ApiError } from '../utils/errors.js'
import { defaultForgeTransport, readJsonOk } from './transport.js'
import type { ForgeTransport } from './transport.js'

/**
 * Teamwork Graph client (Phase 2 §2.2) — 9 curated queries.
 *
 * LIVE-VERIFICATION REQUIRED before deploy: exact root-field arguments,
 * connection envelope (edges/nodes vs array), and cursor variable names are
 * assumed from research and isolated here via tolerant extractors.
 * Default transport uses requestTeamworkGraph (see transport.ts).
 */

export interface GraphPage<T> {
  items: T[]
  endCursor: string | null
  hasNextPage: boolean
}

type GraphData = Record<string, unknown>

const GraphEnvelopeSchema = z.object({
  data: z.record(z.string(), z.unknown()).nullish(),
  errors: z
    .array(z.looseObject({ message: z.string().optional() }))
    .nullish(),
})

async function fetchGraphData(
  transport: ForgeTransport,
  query: string,
  variables: Record<string, unknown>,
  endpoint: string,
): Promise<GraphData> {
  const response = await transport.requestGraph(query, variables)
  const raw = await readJsonOk(response, endpoint)
  const envelope = GraphEnvelopeSchema.safeParse(raw)
  if (!envelope.success) {
    throw new ApiError(`Malformed Teamwork Graph response for ${endpoint}`, response.status, endpoint, {
      raw,
    })
  }
  const { data, errors } = envelope.data
  if ((data === null || data === undefined) && errors != null && errors.length > 0) {
    throw new ApiError(`Teamwork Graph errors for ${endpoint}`, response.status, endpoint, {
      errors,
    })
  }
  return data ?? {}
}

/** Cursor loop: variables get `after` (and `first: 25`) injected per page. */
export async function paginateGraphQuery<T>(
  query: string,
  variables: Record<string, unknown>,
  extractPage: (data: GraphData) => GraphPage<T>,
  transport: ForgeTransport = defaultForgeTransport,
): Promise<T[]> {
  const all: T[] = []
  let after: string | undefined
  for (let page = 0; page < 100; page += 1) {
    const data = await fetchGraphData(
      transport,
      query,
      { ...variables, first: 25, ...(after !== undefined ? { after } : {}) },
      'teamworkGraph',
    )
    const { items, endCursor, hasNextPage } = extractPage(data)
    all.push(...items)
    if (!hasNextPage || endCursor === null || endCursor === after) break
    after = endCursor
  }
  return all
}

async function fetchGraphOnce<T>(
  query: string,
  variables: Record<string, unknown>,
  extract: (data: GraphData) => T,
  transport: ForgeTransport = defaultForgeTransport,
): Promise<T> {
  const data = await fetchGraphData(transport, query, variables, 'teamworkGraph')
  return extract(data)
}

// ---------- tolerant normalization helpers ----------

interface RawPageInfo {
  hasNextPage: boolean
  endCursor: string | null
}

function pageInfoOf(raw: Record<string, unknown>): RawPageInfo {
  const pageInfo = raw['pageInfo']
  if (typeof pageInfo === 'object' && pageInfo !== null) {
    const record = pageInfo as Record<string, unknown>
    return {
      hasNextPage: record['hasNextPage'] === true,
      endCursor: typeof record['endCursor'] === 'string' ? record['endCursor'] : null,
    }
  }
  return { hasNextPage: false, endCursor: null }
}

function parseItems<T>(rawItems: unknown[], schema: z.ZodType<T>): T[] {
  const items: T[] = []
  for (const raw of rawItems) {
    const parsed = schema.safeParse(raw)
    if (parsed.success) items.push(parsed.data)
  }
  return items
}

/** Normalizes array | connection{edges/pageInfo} | single object → GraphPage. */
export function normalizeConnection<T>(
  fieldValue: unknown,
  schema: z.ZodType<T>,
): GraphPage<T> {
  if (Array.isArray(fieldValue)) {
    // Tolerate arrays of connection edges ({node, cursor}) as well as plain items.
    const unwrapped = fieldValue.map((item) =>
      typeof item === 'object' && item !== null && 'node' in item
        ? (item as Record<string, unknown>)['node']
        : item,
    )
    return { items: parseItems(unwrapped, schema), endCursor: null, hasNextPage: false }
  }
  if (typeof fieldValue === 'object' && fieldValue !== null) {
    const record = fieldValue as Record<string, unknown>
    const info = pageInfoOf(record)
    const edges = record['edges']
    if (Array.isArray(edges)) {
      const nodes = edges.map((edge) => {
        if (typeof edge === 'object' && edge !== null && 'node' in edge) {
          return (edge as Record<string, unknown>)['node']
        }
        return edge
      })
      const last = edges[edges.length - 1]
      const lastCursor =
        typeof last === 'object' && last !== null && typeof (last as Record<string, unknown>)['cursor'] === 'string'
          ? ((last as Record<string, unknown>)['cursor'] as string)
          : null
      return {
        items: parseItems(nodes, schema),
        endCursor: info.endCursor ?? lastCursor,
        hasNextPage: info.hasNextPage,
      }
    }
    const nodes = record['nodes']
    if (Array.isArray(nodes)) {
      return { items: parseItems(nodes, schema), endCursor: info.endCursor, hasNextPage: info.hasNextPage }
    }
    const single = parseItems([fieldValue], schema)
    return { items: single, endCursor: info.endCursor, hasNextPage: info.hasNextPage }
  }
  return { items: [], endCursor: null, hasNextPage: false }
}

const fieldOf = (data: GraphData, field: string): unknown => data[field]

// ---------- schemas ----------

export const TeamRefSchema = z.looseObject({
  teamId: z.string().optional(),
  id: z.string().optional(),
  teamName: z.string().optional(),
  name: z.string().optional(),
  teamType: z.string().nullish(),
})
export type TeamRef = z.infer<typeof TeamRefSchema>

export interface Team {
  teamId: string
  teamName: string
  teamType: string | null
}

export const mapTeam = (raw: TeamRef): Team => ({
  teamId: raw.teamId ?? raw.id ?? 'unknown',
  teamName: raw.teamName ?? raw.name ?? 'Unknown Team',
  teamType: raw.teamType ?? null,
})

export const UserRefSchema = z.looseObject({
  accountId: z.string().optional(),
  id: z.string().optional(),
  displayName: z.string().nullish(),
  name: z.string().nullish(),
})
export type UserRef = z.infer<typeof UserRefSchema>

export interface GraphUser {
  accountId: string
  displayName: string | null
}

export const mapUser = (raw: UserRef): GraphUser | null => {
  const accountId = raw.accountId ?? raw.id
  if (accountId === undefined) return null
  return { accountId, displayName: raw.displayName ?? raw.name ?? null }
}

export const ActiveProjectSchema = z.looseObject({
  projectKey: z.string().optional(),
  key: z.string().optional(),
  id: z.string().optional(),
  projectName: z.string().nullish(),
  name: z.string().nullish(),
})
export type ActiveProject = z.infer<typeof ActiveProjectSchema>

export interface TeamProject {
  projectKey: string
  projectName: string | null
}

export const mapProject = (raw: ActiveProject): TeamProject | null => {
  const projectKey = raw.projectKey ?? raw.key ?? raw.id
  if (projectKey === undefined) return null
  return { projectKey, projectName: raw.projectName ?? raw.name ?? null }
}

export const AssignedWorkItemSchema = z.looseObject({
  key: z.string().optional(),
  id: z.string().optional(),
  summary: z.string().nullish(),
  status: z
    .union([z.string(), z.object({ name: z.string().optional() })])
    .nullish(),
})
export type AssignedWorkItem = z.infer<typeof AssignedWorkItemSchema>

export const WorkItemCommentMetaSchema = z.looseObject({
  authorAccountId: z.string().optional(),
  author: z
    .object({ accountId: z.string().optional(), id: z.string().optional() })
    .nullish(),
  created: z.string().nullish(),
  timestamp: z.string().nullish(),
  updated: z.string().nullish(),
})
export type WorkItemCommentMeta = z.infer<typeof WorkItemCommentMetaSchema>

export interface NormalizedCommentMeta {
  authorAccountId: string | null
  createdAt: string | null
}

export const mapCommentMeta = (raw: WorkItemCommentMeta): NormalizedCommentMeta => ({
  authorAccountId: raw.authorAccountId ?? raw.author?.accountId ?? raw.author?.id ?? null,
  createdAt: raw.created ?? raw.timestamp ?? raw.updated ?? null,
})

export const CreatedContentSchema = z.looseObject({
  id: z.string().optional(),
  title: z.string().nullish(),
  url: z.string().nullish(),
})
export type CreatedContent = z.infer<typeof CreatedContentSchema>

// ---------- queries (assumed shapes — verify live) ----------

const connectionSelection = (fields: string): string =>
  `edges { node { ${fields} } cursor } pageInfo { hasNextPage endCursor }`

export const QUERIES = {
  userTeams: `query EchoUserTeams($accountId: String!, $first: Int, $after: String) { teamworkGraph_userTeams(accountId: $accountId, first: $first, after: $after) { ${connectionSelection('teamId teamName teamType')} } }`,
  teamUsers: `query EchoTeamUsers($teamId: String!, $first: Int, $after: String) { teamworkGraph_teamUsers(teamId: $teamId, first: $first, after: $after) { ${connectionSelection('accountId displayName')} } }`,
  userManager: `query EchoUserManager($accountId: String!) { teamworkGraph_userManager(accountId: $accountId) { accountId displayName } }`,
  userDirectReports: `query EchoUserDirectReports($accountId: String!, $first: Int, $after: String) { teamworkGraph_userDirectReports(accountId: $accountId, first: $first, after: $after) { ${connectionSelection('accountId displayName')} } }`,
  teamActiveProjects: `query EchoTeamActiveProjects($teamId: String!, $first: Int, $after: String) { teamworkGraph_teamActiveProjects(teamId: $teamId, first: $first, after: $after) { ${connectionSelection('projectKey projectName')} } }`,
  userAssignedWorkItems: `query EchoUserAssignedWorkItems($accountId: String!, $first: Int, $after: String) { atlassianUserAssignedJiraWorkItems(accountId: $accountId, first: $first, after: $after) { ${connectionSelection('key summary')} } }`,
  workItemComments: `query EchoWorkItemComments($issueKey: String!, $first: Int, $after: String) { jiraWorkItemComments(issueKey: $issueKey, first: $first, after: $after) { ${connectionSelection('authorAccountId created')} } }`,
  userCreatedContent: `query EchoUserCreatedContent($accountId: String!, $first: Int, $after: String) { atlassianUserContent(accountId: $accountId, roles: [CREATED], first: $first, after: $after) { ${connectionSelection('id title')} } }`,
  pageContributors: `query EchoPageContributors($pageId: String!, $first: Int, $after: String) { confluencePageContributors(pageId: $pageId, first: $first, after: $after) { ${connectionSelection('accountId')} } }`,
} as const

// ---------- 9 query functions ----------

export async function getUserTeams(
  accountId: string,
  transport: ForgeTransport = defaultForgeTransport,
): Promise<Team[]> {
  const raws = await paginateGraphQuery<TeamRef>(
    QUERIES.userTeams,
    { accountId },
    (data) => normalizeConnection(fieldOf(data, 'teamworkGraph_userTeams'), TeamRefSchema),
    transport,
  )
  return raws.map(mapTeam)
}

export async function getTeamUsers(
  teamId: string,
  transport: ForgeTransport = defaultForgeTransport,
): Promise<GraphUser[]> {
  const raws = await paginateGraphQuery<UserRef>(
    QUERIES.teamUsers,
    { teamId },
    (data) => normalizeConnection(fieldOf(data, 'teamworkGraph_teamUsers'), UserRefSchema),
    transport,
  )
  return raws.flatMap((raw) => {
    const user = mapUser(raw)
    return user === null ? [] : [user]
  })
}

export async function getUserManager(
  accountId: string,
  transport: ForgeTransport = defaultForgeTransport,
): Promise<GraphUser | null> {
  return fetchGraphOnce(
    QUERIES.userManager,
    { accountId },
    (data) => {
      const page = normalizeConnection(fieldOf(data, 'teamworkGraph_userManager'), UserRefSchema)
      const first = page.items[0]
      return first === undefined ? null : mapUser(first)
    },
    transport,
  )
}

export async function getUserDirectReports(
  accountId: string,
  transport: ForgeTransport = defaultForgeTransport,
): Promise<GraphUser[]> {
  const raws = await paginateGraphQuery<UserRef>(
    QUERIES.userDirectReports,
    { accountId },
    (data) =>
      normalizeConnection(fieldOf(data, 'teamworkGraph_userDirectReports'), UserRefSchema),
    transport,
  )
  return raws.flatMap((raw) => {
    const user = mapUser(raw)
    return user === null ? [] : [user]
  })
}

export async function getTeamActiveProjects(
  teamId: string,
  transport: ForgeTransport = defaultForgeTransport,
): Promise<TeamProject[]> {
  const raws = await paginateGraphQuery<ActiveProject>(
    QUERIES.teamActiveProjects,
    { teamId },
    (data) =>
      normalizeConnection(fieldOf(data, 'teamworkGraph_teamActiveProjects'), ActiveProjectSchema),
    transport,
  )
  return raws.flatMap((raw) => {
    const project = mapProject(raw)
    return project === null ? [] : [project]
  })
}

export async function getUserAssignedWorkItems(
  accountId: string,
  transport: ForgeTransport = defaultForgeTransport,
): Promise<AssignedWorkItem[]> {
  return paginateGraphQuery<AssignedWorkItem>(
    QUERIES.userAssignedWorkItems,
    { accountId },
    (data) =>
      normalizeConnection(fieldOf(data, 'atlassianUserAssignedJiraWorkItems'), AssignedWorkItemSchema),
    transport,
  )
}

export async function getWorkItemCommentMeta(
  issueKey: string,
  transport: ForgeTransport = defaultForgeTransport,
): Promise<NormalizedCommentMeta[]> {
  const raws = await paginateGraphQuery<WorkItemCommentMeta>(
    QUERIES.workItemComments,
    { issueKey },
    (data) => normalizeConnection(fieldOf(data, 'jiraWorkItemComments'), WorkItemCommentMetaSchema),
    transport,
  )
  return raws.map(mapCommentMeta)
}

export async function getUserCreatedContent(
  accountId: string,
  transport: ForgeTransport = defaultForgeTransport,
): Promise<CreatedContent[]> {
  return paginateGraphQuery<CreatedContent>(
    QUERIES.userCreatedContent,
    { accountId },
    (data) => normalizeConnection(fieldOf(data, 'atlassianUserContent'), CreatedContentSchema),
    transport,
  )
}

export async function getPageContributors(
  pageId: string,
  transport: ForgeTransport = defaultForgeTransport,
): Promise<string[]> {
  return paginateGraphQuery<string>(
    QUERIES.pageContributors,
    { pageId },
    (data) => {
      const page = normalizeConnection(fieldOf(data, 'confluencePageContributors'), UserRefSchema)
      return {
        items: page.items.flatMap((raw) => {
          const user = mapUser(raw)
          return user === null ? [] : [user.accountId]
        }),
        endCursor: page.endCursor,
        hasNextPage: page.hasNextPage,
      }
    },
    transport,
  )
}

/** §2.2 attribution algorithm. Never throws. */
export async function resolveTeamAttribution(
  accountId: string,
  transport: ForgeTransport = defaultForgeTransport,
): Promise<{ teamId: string; teamName: string }> {
  try {
    const teams = await getUserTeams(accountId, transport)
    const first = teams[0]
    if (first === undefined) return { teamId: 'unknown', teamName: 'Unknown Team' }
    return { teamId: first.teamId, teamName: first.teamName }
  } catch {
    return { teamId: 'unknown', teamName: 'Unknown Team' }
  }
}
