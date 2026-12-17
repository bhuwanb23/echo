import { RateLimitError } from './errors.js'

export interface RetryOptions {
  maxAttempts: number
  baseDelayMs: number
  /** Injectable random source for deterministic tests. Default Math.random. */
  random?: () => number
}

const sleep = (ms: number): Promise<void> =>
  new Promise((resolve) => {
    setTimeout(resolve, ms)
  })

/**
 * Exponential backoff: baseDelayMs * 2^(attempt-1) with ±10% jitter.
 * RateLimitError sleeps exactly retryAfterMs (no jitter, no computed backoff).
 * Re-throws the original error after maxAttempts.
 */
export async function withRetry<T>(
  fn: () => Promise<T>,
  options: RetryOptions = { maxAttempts: 3, baseDelayMs: 500 },
): Promise<T> {
  const random = options.random ?? Math.random
  let lastError: Error | undefined

  for (let attempt = 1; attempt <= options.maxAttempts; attempt += 1) {
    try {
      return await fn()
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err))
      if (err instanceof RateLimitError) {
        await sleep(err.retryAfterMs)
      } else if (attempt < options.maxAttempts) {
        const computed = options.baseDelayMs * 2 ** (attempt - 1)
        await sleep(computed * (0.9 + random() * 0.2))
      }
    }
  }

  throw lastError
}
