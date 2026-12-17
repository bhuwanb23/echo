/**
 * Defensive parsing of the Forge Custom UI context (Phase 6). The bridge
 * `view.getContext()` shape varies by module ({moduleKey, extension:{...}}
 * vs flat extension), so fields are read through nested-or-flat fallbacks.
 * Pure + unit-tested; routing is derived from module key / extension type.
 */

export interface ParsedContext {
  moduleKey: string | null
  extensionType: string | null
  issueKey: string | null
  projectKey: string | null
  location: string | null
}

export type Route = 'issue' | 'project' | 'admin' | 'unknown'

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null
    ? (value as Record<string, unknown>)
    : null
}

function asString(value: unknown): string | null {
  return typeof value === 'string' && value.length > 0 ? value : null
}

export function parseContext(raw: unknown): ParsedContext {
  const root = asRecord(raw) ?? {}
  const extension = asRecord(root['extension']) ?? root
  const issue = asRecord(extension['issue'])
  const project = asRecord(extension['project'])
  return {
    moduleKey: asString(root['moduleKey']) ?? asString(extension['moduleKey']),
    extensionType: asString(extension['type']) ?? asString(root['type']),
    issueKey: asString(issue?.['key']) ?? asString(extension['issueKey']),
    projectKey: asString(project?.['key']) ?? asString(extension['projectKey']),
    location: asString(extension['location']),
  }
}

export function routeFor(context: ParsedContext): Route {
  const haystack = `${context.moduleKey ?? ''} ${context.extensionType ?? ''}`.toLowerCase()
  if (haystack.includes('issuepanel') || haystack.includes('issue-panel') || haystack.includes('issue')) {
    return 'issue'
  }
  if (haystack.includes('admin')) return 'admin'
  if (haystack.includes('project')) return 'project'
  if (context.issueKey !== null) return 'issue'
  if (context.projectKey !== null) return 'project'
  return 'unknown'
}
