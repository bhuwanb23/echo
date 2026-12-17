/** Phase 1 §1.3 error hierarchy. No untyped catches at API/storage boundaries. */

export class EchoError extends Error {
  code: string
  readonly context?: Readonly<Record<string, unknown>>

  constructor(message: string, code: string, context?: Readonly<Record<string, unknown>>) {
    super(message)
    this.name = 'EchoError'
    this.code = code
    if (context !== undefined) {
      this.context = context
    }
  }
}

export class ApiError extends EchoError {
  readonly statusCode: number
  readonly endpoint: string

  constructor(
    message: string,
    statusCode: number,
    endpoint: string,
    context?: Readonly<Record<string, unknown>>,
  ) {
    super(message, 'API_ERROR', { statusCode, endpoint, ...context })
    this.name = 'ApiError'
    this.statusCode = statusCode
    this.endpoint = endpoint
  }
}

export class RateLimitError extends ApiError {
  readonly retryAfterMs: number

  constructor(message: string, endpoint: string, retryAfterMs: number) {
    super(message, 429, endpoint)
    this.name = 'RateLimitError'
    this.code = 'RATE_LIMIT'
    this.retryAfterMs = retryAfterMs
  }
}

export class StorageError extends EchoError {
  readonly key: string
  readonly operation: string

  constructor(message: string, key: string, operation: string) {
    super(message, 'STORAGE_ERROR', { key, operation })
    this.name = 'StorageError'
    this.key = key
    this.operation = operation
  }
}

export class InsufficientDataError extends EchoError {
  readonly required: number
  readonly found: number

  constructor(required: number, found: number) {
    super(
      `Insufficient sprint history: found ${found}, need ${required}`,
      'INSUFFICIENT_DATA',
      { required, found },
    )
    this.name = 'InsufficientDataError'
    this.required = required
    this.found = found
  }
}
