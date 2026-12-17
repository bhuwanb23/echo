import { afterEach, describe, expect, it, vi } from 'vitest'

import { RateLimitError } from '../../src/utils/errors.js'
import { withRetry } from '../../src/utils/retry.js'

afterEach(() => {
  vi.useRealTimers()
})

describe('withRetry jitter (§2.5)', () => {
  it('RateLimitError sleeps exactly retryAfterMs (no jitter)', async () => {
    vi.useFakeTimers()
    let calls = 0
    const promise = withRetry(
      async () => {
        calls += 1
        if (calls === 1) throw new RateLimitError('slow', '/x', 5000)
        return 'ok'
      },
      { maxAttempts: 3, baseDelayMs: 100, random: () => 0.5 },
    )
    await vi.advanceTimersByTimeAsync(4999)
    expect(calls).toBe(1)
    await vi.advanceTimersByTimeAsync(1)
    await expect(promise).resolves.toBe('ok')
    expect(calls).toBe(2)
  })

  it('computed backoff applies ±10% jitter from injected random', async () => {
    vi.useFakeTimers()
    let calls = 0
    // random () => 0 → factor 0.9 → first retry after exactly 90ms (base 100)
    const promise = withRetry(
      async () => {
        calls += 1
        if (calls === 1) throw new Error('flaky')
        return 'ok'
      },
      { maxAttempts: 3, baseDelayMs: 100, random: () => 0 },
    )
    await vi.advanceTimersByTimeAsync(89)
    expect(calls).toBe(1)
    await vi.advanceTimersByTimeAsync(1)
    await expect(promise).resolves.toBe('ok')
    expect(calls).toBe(2)
  })

  it('factor 1.1 at random()=1 → 110ms', async () => {
    vi.useFakeTimers()
    let calls = 0
    const promise = withRetry(
      async () => {
        calls += 1
        if (calls === 1) throw new Error('flaky')
        return 'ok'
      },
      { maxAttempts: 2, baseDelayMs: 100, random: () => 1 },
    )
    await vi.advanceTimersByTimeAsync(109)
    expect(calls).toBe(1)
    await vi.advanceTimersByTimeAsync(1)
    await expect(promise).resolves.toBe('ok')
  })
})
