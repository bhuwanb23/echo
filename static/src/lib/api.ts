import { invoke, rovo, view } from '@forge/bridge'

import {
  AdminBoardsResponseSchema,
  AdminStateResponseSchema,
  ClearDataResponseSchema,
  CompareTeamsResponseSchema,
  ConfigureTeamResponseSchema,
  DashboardResponseSchema,
  FindResolverResponseSchema,
  IssueBadgesResponseSchema,
  LinkRetroPageResponseSchema,
  SeedDemoDataResponseSchema,
  AddRetroActionResponseSchema,
} from './types.js'
import type {
  AdminBoardsResponse,
  AdminStateResponse,
  ClearDataResponse,
  CompareTeamsResponse,
  ConfigureTeamResponse,
  DashboardResponse,
  FindResolverResponse,
  IssueBadgesResponse,
  LinkRetroPageResponse,
  SeedDemoDataResponse,
} from './types.js'

/**
 * Typed wrappers over the bridge `invoke` (Phase 6). Every response is
 * Zod-parsed at this boundary. Function keys match the `define` names in
 * src/ui/*.ts resolvers.
 */

async function call<T>(
  schema: { parse(data: unknown): T },
  functionKey: string,
  payload?: Record<string, unknown>,
): Promise<T> {
  const raw: unknown = await invoke(functionKey, payload)
  return schema.parse(raw)
}

export async function fetchForgeContext(): Promise<unknown> {
  const raw: unknown = await view.getContext()
  return raw
}

/** Open the ECHO Rovo agent with a pre-filled prompt (bridge rovo.open). */
export async function openEchoRovo(prompt: string): Promise<void> {
  await rovo.open({ type: 'forge', agentName: 'ECHO', agentKey: 'echo-agent', prompt })
}

export function getIssueBadges(issueKey: string): Promise<IssueBadgesResponse> {
  return call(IssueBadgesResponseSchema, 'getIssueBadges', { issueKey })
}

export function getDashboard(input: {
  projectKey?: string
  teamId?: string
}): Promise<DashboardResponse> {
  const payload: Record<string, unknown> = {}
  if (input.projectKey !== undefined) payload['projectKey'] = input.projectKey
  if (input.teamId !== undefined) payload['teamId'] = input.teamId
  return call(DashboardResponseSchema, 'getDashboard', payload)
}

export function findResolverForPattern(input: {
  teamId: string
  patternId: string
}): Promise<FindResolverResponse> {
  return call(FindResolverResponseSchema, 'findResolverForPattern', { ...input })
}

export function addRetroAction(input: {
  teamId: string
  sprintId: string
  patternId: string
  actionText: string
}): Promise<unknown> {
  return call(AddRetroActionResponseSchema, 'addRetroAction', { ...input })
}

export function linkRetroPage(input: {
  teamId: string
  sprintId: string
  pageId: string
}): Promise<LinkRetroPageResponse> {
  return call(LinkRetroPageResponseSchema, 'linkRetroPage', { ...input })
}

export function compareTeams(teamIds: string[]): Promise<CompareTeamsResponse> {
  return call(CompareTeamsResponseSchema, 'compareTeams', { teamIds })
}

export function listBoards(): Promise<AdminBoardsResponse> {
  return call(AdminBoardsResponseSchema, 'listBoards', {})
}

export function getAdminState(): Promise<AdminStateResponse> {
  return call(AdminStateResponseSchema, 'getAdminState', {})
}

export function configureTeam(input: {
  teamId?: string
  boardId: number
  projectKey?: string
  config: Record<string, unknown>
}): Promise<ConfigureTeamResponse> {
  const payload: Record<string, unknown> = { boardId: input.boardId, config: input.config }
  if (input.teamId !== undefined) payload['teamId'] = input.teamId
  if (input.projectKey !== undefined) payload['projectKey'] = input.projectKey
  return call(ConfigureTeamResponseSchema, 'configureTeam', payload)
}

export function seedDemoData(): Promise<SeedDemoDataResponse> {
  return call(SeedDemoDataResponseSchema, 'seedDemoData', { confirm: true })
}

export function clearAllData(): Promise<ClearDataResponse> {
  return call(ClearDataResponseSchema, 'clearData', { scope: 'all', confirm: true })
}
