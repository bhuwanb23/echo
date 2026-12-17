/**
 * Phase 0 placeholders for typed API clients.
 * Real Zod-typed clients (jiraAgile/jiraRest/confluence/teamworkGraph)
 * land in the API phase. Kept in one file until then to avoid dead modules.
 */
export const API_CLIENTS = ['jiraAgile', 'jiraRest', 'confluence', 'teamworkGraph'] as const

export type ApiClientName = (typeof API_CLIENTS)[number]
