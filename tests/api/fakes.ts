import type {
  ForgeTransport,
  TransportInit,
  TransportResponse,
} from '../../src/api/transport.js'

export interface FakeResponseOptions {
  status?: number
  headers?: Record<string, string>
  jsonError?: Error
}

export function jsonResponse(body: unknown, options: FakeResponseOptions = {}): TransportResponse {
  const status = options.status ?? 200
  const headerMap = new Map(
    Object.entries(options.headers ?? {}).map(([k, v]) => [k.toLowerCase(), v]),
  )
  return {
    ok: status >= 200 && status < 300,
    status,
    statusText: '',
    headers: { get: (name) => headerMap.get(name.toLowerCase()) ?? null },
    json: async () => {
      if (options.jsonError !== undefined) throw options.jsonError
      return body
    },
  }
}

export type JiraHandler = (path: string) => Promise<TransportResponse>
export type GraphHandler = (
  query: string,
  variables: Record<string, unknown>,
) => Promise<TransportResponse>

export class FakeTransport implements ForgeTransport {
  readonly jiraCalls: string[] = []
  readonly confluenceCalls: string[] = []
  readonly graphCalls: Array<{ query: string; variables: Record<string, unknown> }> = []

  constructor(
    private readonly handlers: {
      jira?: JiraHandler
      confluence?: JiraHandler
      graph?: GraphHandler
    } = {},
  ) {}

  private async invoke(
    handler: JiraHandler | undefined,
    path: string,
    label: string,
  ): Promise<TransportResponse> {
    if (handler === undefined) throw new Error(`FakeTransport: no ${label} handler for ${path}`)
    return handler(path)
  }

  requestJira(path: string, _init?: TransportInit): Promise<TransportResponse> {
    this.jiraCalls.push(path)
    return this.invoke(this.handlers.jira, path, 'jira')
  }

  requestConfluence(path: string, _init?: TransportInit): Promise<TransportResponse> {
    this.confluenceCalls.push(path)
    return this.invoke(this.handlers.confluence, path, 'confluence')
  }

  requestGraph(
    query: string,
    variables: Record<string, unknown> = {},
  ): Promise<TransportResponse> {
    this.graphCalls.push({ query, variables })
    if (this.handlers.graph === undefined) {
      return Promise.reject(new Error('FakeTransport: no graph handler'))
    }
    return this.handlers.graph(query, variables)
  }
}

/** In-memory StorageClient fake with fault injection. */
export class FakeStorageClient {
  readonly data = new Map<string, unknown>()
  failGet = false
  failSet = false
  failDelete = false

  get = async (key: string): Promise<unknown> => {
    if (this.failGet) throw new Error('storage down')
    return this.data.get(key)
  }

  set = async (key: string, value: unknown): Promise<void> => {
    if (this.failSet) throw new Error('storage down')
    this.data.set(key, value)
  }

  delete = async (key: string): Promise<void> => {
    if (this.failDelete) throw new Error('storage down')
    this.data.delete(key)
  }
}
