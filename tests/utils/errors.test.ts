import { describe, expect, it } from 'vitest'

import {
  ApiError,
  EchoError,
  InsufficientDataError,
  RateLimitError,
  StorageError,
} from '../../src/utils/errors.js'
import { withRetry } from '../../src/utils/retry.js'

describe('typed errors (Phase 1 hierarchy)', () => {
  it('carries codes and fields', () => {
    const api = new ApiError('boom', 503, '/rest/api/3/issue/PROJ-1')
    expect(api.code).toBe('API_ERROR')
    expect(api.statusCode).toBe(503)
    expect(api.endpoint).toBe('/rest/api/3/issue/PROJ-1')
    expect(api).toBeInstanceOf(EchoError)

    const storage = new StorageError('bad read', 'echo:team:t1:sprint:1', 'get')
    expect(storage.code).toBe('STORAGE_ERROR')
    expect(storage.key).toBe('echo:team:t1:sprint:1')
    expect(storage.operation).toBe('get')

    const insufficient = new InsufficientDataError(6, 2)
    expect(insufficient.required).toBe(6)
    expect(insufficient.found).toBe(2)
    expect(insufficient.message).toContain('found 2, need 6')

    const rateLimited = new RateLimitError('slow down', '/rest/agile/1.0/sprint/1', 250)
    expect(rateLimited.retryAfterMs).toBe(250)
    expect(rateLimited.statusCode).toBe(429)
    expect(rateLimited.code).toBe('RATE_LIMIT')
    expect(rateLimited).toBeInstanceOf(ApiError)

    expect(new EchoError('x', 'X').code).toBe('X')
    expect(new EchoError('x', 'X', { k: 1 }).context).toEqual({ k: 1 })
    expect(new EchoError('x', 'X').context).toBeUndefined()
  })
})

describe('withRetry', () => {
  it('returns first success', async () => {
    await expect(withRetry(async () => 'ok', { maxAttempts: 3, baseDelayMs: 1 })).resolves.toBe(
      'ok',
    )
  })

  it('retries then succeeds', async () => {
    let calls = 0
    const result = await withRetry(
      async () => {
        calls += 1
        if (calls < 3) throw new Error('flaky')
        return 'ok'
      },
      { maxAttempts: 3, baseDelayMs: 1 },
    )
    expect(result).toBe('ok')
    expect(calls).toBe(3)
  })

  it('rethrows after exhausting attempts', async () => {
    await expect(
      withRetry(
        async () => {
          throw new Error('down')
        },
        { maxAttempts: 2, baseDelayMs: 1 },
      ),
    ).rejects.toThrow('down')
  })
})
