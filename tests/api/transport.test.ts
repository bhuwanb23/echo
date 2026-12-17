import { describe, expect, it } from 'vitest'
import { z } from 'zod'

import {
  getJsonParsed,
  paginateJira,
  parseRetryAfterMs,
  parseWithSchema,
  readJsonOk,
} from '../../src/api/transport.js'
import { ApiError, RateLimitError } from '../../src/utils/errors.js'

import { FakeTransport, jsonResponse } from './fakes.js'

describe('readJsonOk / rate limiting', () => {
  it('429 → RateLimitError honouring Retry-After seconds', async () => {
    const res = jsonResponse({}, { status: 429, headers: { 'retry-after': '2' } })
    await expect(readJsonOk(res, '/x')).rejects.toMatchObject({
      retryAfterMs: 2000,
      statusCode: 429,
    })
    await expect(readJsonOk(res, '/x')).rejects.toBeInstanceOf(RateLimitError)
  })

  it('parseRetryAfterMs handles HTTP-date and missing header', () => {
    const future = new Date(Date.now() + 5000).toUTCString()
    expect(parseRetryAfterMs({ get: () => future })).toBeGreaterThan(4000)
    expect(parseRetryAfterMs({ get: () => null })).toBe(60_000)
    expect(parseRetryAfterMs(undefined)).toBe(60_000)
    expect(parseRetryAfterMs({ get: () => 'soon-ish' })).toBe(60_000)
  })

  it('404 → ApiError with statusCode 404 (not a RateLimitError)', async () => {
    const res = jsonResponse({ errorMessages: ['Issue does not exist'] }, { status: 404 })
    await expect(readJsonOk(res, '/rest/api/3/issue/PROJ-404')).rejects.toMatchObject({
      statusCode: 404,
      endpoint: '/rest/api/3/issue/PROJ-404',
    })
    await expect(readJsonOk(res, '/x')).rejects.not.toBeInstanceOf(RateLimitError)
  })

  it('non-429 failure → ApiError with status; bad JSON → ApiError with cause', async () => {
    await expect(readJsonOk(jsonResponse({}, { status: 503 }), '/x')).rejects.toBeInstanceOf(
      ApiError,
    )
    await expect(
      readJsonOk(jsonResponse(null, { jsonError: new Error('bad json') }), '/x'),
    ).rejects.toMatchObject({ statusCode: 200 })
  })
})

describe('parseWithSchema', () => {
  it('failure throws ApiError carrying raw payload in context (§2.1)', () => {
    const schema = z.object({ n: z.number() })
    try {
      parseWithSchema(schema, { n: 'nope' }, '/endpoint')
      expect.unreachable()
    } catch (err) {
      expect(err).toBeInstanceOf(ApiError)
      const apiErr = err as ApiError
      expect(apiErr.endpoint).toBe('/endpoint')
      expect(apiErr.context?.['raw']).toEqual({ n: 'nope' })
    }
  })
})

describe('getJsonParsed retry integration', () => {
  it('retries a 429 (Retry-After 0) then succeeds', async () => {
    let calls = 0
    const transport = new FakeTransport({
      jira: async () => {
        calls += 1
        return calls === 1
          ? jsonResponse({}, { status: 429, headers: { 'retry-after': '0' } })
          : jsonResponse({ displayName: 'Dana Kim' })
      },
    })
    const schema = z.object({ displayName: z.string() })
    const parsed = await getJsonParsed(schema, transport, 'jira', '/rest/api/3/user')
    expect(parsed.displayName).toBe('Dana Kim')
    expect(calls).toBe(2)
  })
})

describe('paginateJira', () => {
  it('accumulates pages until isLast', async () => {
    const pages = await paginateJira(async (startAt) =>
      startAt === 0
        ? { items: [1, 2], isLast: false, startAt: 0, maxResults: 2 }
        : { items: [3], isLast: true, startAt: 2, maxResults: 2 },
    )
    expect(pages).toEqual([1, 2, 3])
  })

  it('stops on an empty page even when isLast is false', async () => {
    const pages = await paginateJira(async () => ({
      items: [] as number[],
      isLast: false,
      startAt: 0,
      maxResults: 50,
    }))
    expect(pages).toEqual([])
  })
})
