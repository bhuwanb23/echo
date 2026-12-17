import { describe, expect, it } from 'vitest'

import {
  ApiError,
  EchoError,
  InsufficientDataError,
  RateLimitError,
  StorageError,
} from '../../src/utils/errors.js'
import { withRetry } from '../../src/utils/retry.js'

describe('typed errors', () => {
  it('carries codes and fields', () => {
    expect(new ApiError('boom', 429).code).toBe('API_ERROR')
    expect(new ApiError('boom', 429).status).toBe(429)
    expect(new StorageError('x').code).toBe('STORAGE_ERROR')
    expect(new InsufficientDataError(2, 6).sprintsFound).toBe(2)
    expect(new RateLimitError(250).retryAfterMs).toBe(250)
    expect(new EchoError('x', 'X').code).toBe('X')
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
