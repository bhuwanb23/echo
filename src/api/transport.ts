import api, { assumeTrustedRoute } from '@forge/api'

import { ApiError, RateLimitError } from '../utils/errors.js'
import { withRetry } from '../utils/retry.js'
import type { RetryOptions } from '../utils/retry.js'

/**
 * Transport seam (Phase 2 §1). Production impl delegates to
 * `api.asUser()`; tests inject fakes. All paths are built internally
 * (ids encodeURIComponent'd by clients) so assumeTrustedRoute is safe here.
 *
 * Graph note: spec §2.2 names requestGraph(/gateway/api/graphql); current
 * @forge/api also exposes requestTeamworkGraph on asUser(). Default impl
 * uses requestTeamworkGraph — CONFIRM against a live test org before deploy
 * (this file is the single place to change if wrong).
 */
export interface TransportResponse {
  ok: boolean
  status: number
  statusText?: string
  headers?: { get(name: string): string | null }
  json(): Promise<unknown>
}

export interface TransportInit {
  method?: string
}

export interface ForgeTransport {
  requestJira(path: string, init?: TransportInit): Promise<TransportResponse>
  requestConfluence(path: string, init?: TransportInit): Promise<TransportResponse>
  requestGraph(
    query: string,
    variables?: Record<string, unknown>,
  ): Promise<TransportResponse>
}

export const defaultForgeTransport: ForgeTransport = {
  async requestJira(path, init) {
    return api.asUser().requestJira(assumeTrustedRoute(path), init)
  },
  async requestConfluence(path, init) {
    return api.asUser().requestConfluence(assumeTrustedRoute(path), init)
  },
  async requestGraph(query, variables) {
    return api.asUser().requestTeamworkGraph(query, variables)
  },
}

const DEFAULT_RETRY_AFTER_MS = 60_000

export function parseRetryAfterMs(headers?: { get(name: string): string | null }): number {
  const raw = headers?.get('retry-after')
  if (raw === null || raw === undefined || raw === '') return DEFAULT_RETRY_AFTER_MS
  const seconds = Number(raw)
  if (Number.isFinite(seconds)) return Math.max(0, Math.round(seconds * 1000))
  const dateMs = Date.parse(raw)
  if (Number.isFinite(dateMs)) return Math.max(0, dateMs - Date.now())
  return DEFAULT_RETRY_AFTER_MS
}

/** Throws ApiError/RateLimitError for non-2xx; returns parsed JSON body otherwise. */
export async function readJsonOk(
  response: TransportResponse,
  endpoint: string,
): Promise<unknown> {
  if (!response.ok) {
    if (response.status === 429) {
      throw new RateLimitError(
        `Rate limited by ${endpoint}`,
        endpoint,
        parseRetryAfterMs(response.headers),
      )
    }
    throw new ApiError(
      `Request to ${endpoint} failed with status ${response.status}`,
      response.status,
      endpoint,
    )
  }
  try {
    return await response.json()
  } catch (err) {
    throw new ApiError(`Failed to parse JSON from ${endpoint}`, response.status, endpoint, {
      cause: err instanceof Error ? err.message : String(err),
    })
  }
}

interface SchemaLike<T> {
  safeParse(data: unknown): { success: true; data: T } | { success: false; error: unknown }
}

/** Zod-parse at the boundary; failures throw ApiError with the raw payload in context (§2.1). */
export function parseWithSchema<T>(schema: SchemaLike<T>, data: unknown, endpoint: string): T {
  const result = schema.safeParse(data)
  if (!result.success) {
    throw new ApiError(`Response schema validation failed for ${endpoint}`, 200, endpoint, {
      raw: data,
      issues: result.error,
    })
  }
  return result.data
}

export async function getJsonParsed<T>(
  schema: SchemaLike<T>,
  transport: ForgeTransport,
  product: 'jira' | 'confluence',
  path: string,
  retryOptions?: RetryOptions,
): Promise<T> {
  const data = await withRetry(async () => {
    const response =
      product === 'jira'
        ? await transport.requestJira(path)
        : await transport.requestConfluence(path)
    return readJsonOk(response, path)
  }, retryOptions)
  return parseWithSchema(schema, data, path)
}

export interface JiraPage<T> {
  items: T[]
  isLast: boolean
  startAt: number
  maxResults: number
  total?: number
}

/** Loops startAt/maxResults pages until isLast (or an empty/repeated page). */
export async function paginateJira<T>(
  fetchPage: (startAt: number, maxResults: number) => Promise<JiraPage<T>>,
  pageSize = 50,
): Promise<T[]> {
  const all: T[] = []
  let startAt = 0
  for (let page = 0; page < 200; page += 1) {
    const result = await fetchPage(startAt, pageSize)
    all.push(...result.items)
    if (result.isLast || result.items.length === 0) break
    const nextStartAt = result.startAt + result.items.length
    if (nextStartAt <= startAt) break
    startAt = nextStartAt
  }
  return all
}
