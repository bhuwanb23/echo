import { RateLimitError } from './errors.js'

export interface RetryOptions {
  maxAttempts: number
  baseDelayMs: number
}

const sleep = (ms: number): Promise<void> =>
  new Promise((resolve) => {
    setTimeout(resolve, ms)
  })

export async function withRetry<T>(
  fn: () => Promise<T>,
  options: RetryOptions = { maxAttempts: 3, baseDelayMs: 500 },
): Promise<T> {
  let lastError: Error | undefined

  for (let attempt = 1; attempt <= options.maxAttempts; attempt += 1) {
    try {
      return await fn()
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err))
      if (err instanceof RateLimitError) {
        await sleep(err.retryAfterMs)
      } else if (attempt < options.maxAttempts) {
        await sleep(options.baseDelayMs * 2 ** (attempt - 1))
      }
    }
  }

  throw lastError
}
