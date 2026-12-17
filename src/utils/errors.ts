export class EchoError extends Error {
  readonly code: string

  constructor(message: string, code: string) {
    super(message)
    this.name = 'EchoError'
    this.code = code
  }
}

export class ApiError extends EchoError {
  readonly status: number

  constructor(message: string, status: number) {
    super(message, 'API_ERROR')
    this.name = 'ApiError'
    this.status = status
  }
}

export class StorageError extends EchoError {
  constructor(message: string) {
    super(message, 'STORAGE_ERROR')
    this.name = 'StorageError'
  }
}

export class InsufficientDataError extends EchoError {
  readonly sprintsFound: number
  readonly required: number

  constructor(sprintsFound: number, required: number) {
    super(
      `Insufficient sprint history: found ${sprintsFound}, need ${required}`,
      'INSUFFICIENT_DATA',
    )
    this.name = 'InsufficientDataError'
    this.sprintsFound = sprintsFound
    this.required = required
  }
}

export class RateLimitError extends EchoError {
  readonly retryAfterMs: number

  constructor(retryAfterMs: number) {
    super('Rate limit hit', 'RATE_LIMIT')
    this.name = 'RateLimitError'
    this.retryAfterMs = retryAfterMs
  }
}
