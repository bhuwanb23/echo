import { makeResolver } from '@forge/resolver'
import { z } from 'zod'

import { createAddRetroActionHandler } from '../actions/retroAction.js'
import { createLinkRetroPageHandler } from '../actions/retroPage.js'
import { createCompareTeamsHandler } from '../actions/compareTeams.js'
import { createFindResolverHandler } from '../actions/resolver.js'
import { createGetSprintForecastHandler } from '../actions/forecast.js'
import { createGetTeamHealthHandler } from '../actions/teamHealth.js'
import {
  enumerateTeamSnapshots,
  resolveDeps,
  sortPatterns,
} from '../actions/shared.js'
import type { ActionDeps } from '../actions/shared.js'
import { listBoards } from '../api/jiraAgile.js'
import { EchoError } from '../utils/errors.js'
import type {
  DetectedPattern,
  HealthScore,
  NotificationRecord,
  RetroAction,
  SprintForecast,
  TeamConfig,
} from '../types/index.js'

/**
 * Project Page resolver (§6.2). Methods: getDashboard (auto-resolves the
 * team from the context projectKey via boards→config match; explicit
 * teamId from the switcher wins), findResolverForPattern, and straight
 * delegates to the retro/compare action factories.
 */

export interface TeamOption {
  teamId: string
  teamName: string
  boardId: number | null
}

export interface VelocityPoint {
  sprintId: string
  sprintName: string
  completionRate: number
}

export interface Dashboard {
  config: TeamConfig
  healthScore: HealthScore
  trend: 'improving' | 'declining' | 'stable'
  previousScore: number | null
  patterns: DetectedPattern[]
  forecast: SprintForecast
  velocity: VelocityPoint[]
  retroActions: RetroAction[]
  notification: NotificationRecord | null
}

export interface DashboardResponse {
  teamId: string | null
  teams: TeamOption[]
  dashboard: Dashboard | null
}

const GetDashboardInputSchema = z.object({
  projectKey: z.string().min(1).optional(),
  teamId: z.string().min(1).optional(),
})

const FindResolverForPatternInputSchema = z.object({
  teamId: z.string().min(1),
  patternId: z.string().min(1),
})

export interface ProjectPageMethods {
  getDashboard(payload: unknown): Promise<DashboardResponse>
  findResolverForPattern(
    payload: unknown,
  ): Promise<Awaited<ReturnType<ReturnType<typeof createFindResolverHandler>>>>
  addRetroAction(payload: unknown): Promise<unknown>
  linkRetroPage(payload: unknown): Promise<unknown>
  compareTeams(payload: unknown): Promise<unknown>
}

function asPayload(payload: unknown): Record<string, unknown> {
  return typeof payload === 'object' && payload !== null
    ? (payload as Record<string, unknown>)
    : {}
}

function topValues(values: readonly string[], limit: number): string[] {
  const counts = new Map<string, number>()
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1)
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, limit)
    .map(([value]) => value)
}

export function createProjectPageMethods(depsInput?: Partial<ActionDeps>): ProjectPageMethods {
  const deps = resolveDeps(depsInput)
  const runHealth = createGetTeamHealthHandler(deps)
  const runForecast = createGetSprintForecastHandler(deps)
  const runFindResolver = createFindResolverHandler(deps)
  const runAddRetroAction = createAddRetroActionHandler(deps)
  const runLinkRetroPage = createLinkRetroPageHandler(deps)
  const runCompareTeams = createCompareTeamsHandler(deps)

  async function listTeams(): Promise<{ teams: TeamOption[]; configs: Map<string, TeamConfig> }> {
    const registry = (await deps.storage.getTeamRegistry()) ?? []
    const teams: TeamOption[] = []
    const configs = new Map<string, TeamConfig>()
    for (const entry of registry) {
      const config = await deps.storage.getConfig(entry.teamId)
      if (config !== null) configs.set(entry.teamId, config)
      teams.push({
        teamId: entry.teamId,
        teamName: entry.teamName === '' ? entry.teamId : entry.teamName,
        boardId: config?.boardId ?? null,
      })
    }
    return { teams, configs }
  }

  return {
    async getDashboard(payload: unknown) {
      const input = GetDashboardInputSchema.parse(payload ?? {})
      const { teams, configs } = await listTeams()

      let teamId: string | null = input.teamId ?? null
      if (teamId === null && input.projectKey !== undefined) {
        const boards = await listBoards(deps.transport)
        const board = boards.find((candidate) => candidate.location.projectKey === input.projectKey)
        if (board !== undefined) {
          teamId = teams.find((team) => team.boardId === board.id)?.teamId ?? null
        }
      }
      if (teamId === null) return { teamId: null, teams, dashboard: null }

      const config = configs.get(teamId) ?? (await deps.storage.getConfig(teamId))
      if (config === null) return { teamId: null, teams, dashboard: null }

      const health = await runHealth({ payload: { teamId } })
      const forecastOut = await runForecast({ payload: { teamId, boardId: config.boardId } })
      const snapshots = await enumerateTeamSnapshots(deps, teamId, config.boardId)
      const velocity = snapshots.slice(-8).map((snapshot) => ({
        sprintId: snapshot.sprintId,
        sprintName: snapshot.sprintName,
        completionRate: snapshot.completionRate,
      }))
      const patterns = sortPatterns(
        (await deps.storage.getLatestPatterns(teamId)) ?? [],
      ) as DetectedPattern[]
      const retroActions = (await deps.storage.getRetroActions(teamId)) ?? []
      const notification = await deps.storage.getLatestNotification(teamId)

      const dashboard: Dashboard = {
        config,
        healthScore: health.healthScore,
        trend: health.trend,
        previousScore: health.previousScore,
        patterns,
        forecast: forecastOut.forecast,
        velocity,
        retroActions,
        notification,
      }
      return { teamId, teams, dashboard }
    },

    async findResolverForPattern(payload: unknown) {
      const input = FindResolverForPatternInputSchema.parse(payload ?? {})
      const config = await deps.storage.getConfig(input.teamId)
      if (config === null) {
        throw new EchoError(`No config for team ${input.teamId}`, 'NOT_FOUND', {
          teamId: input.teamId,
        })
      }
      const snapshots = await enumerateTeamSnapshots(deps, input.teamId, config.boardId)
      const latest = snapshots[snapshots.length - 1]
      const blockedIssues =
        latest?.issues.filter((issue) => issue.externalBlockerTeamId !== null) ?? []
      const labels = topValues(blockedIssues.flatMap((issue) => issue.labels), 3)
      const components = topValues(blockedIssues.flatMap((issue) => issue.components), 3)
      const firstKey = blockedIssues[0]?.key ?? ''
      const dashIndex = firstKey.indexOf('-')
      const projectKey = dashIndex > 0 ? firstKey.slice(0, dashIndex) : undefined

      const resolverPayload: Record<string, unknown> = { requestingTeamId: input.teamId }
      if (labels.length > 0) resolverPayload['labels'] = labels
      if (components.length > 0) resolverPayload['components'] = components
      if (projectKey !== undefined) resolverPayload['projectKey'] = projectKey
      return runFindResolver({ payload: resolverPayload })
    },

    async addRetroAction(payload: unknown) {
      return runAddRetroAction({ payload: asPayload(payload) })
    },

    async linkRetroPage(payload: unknown) {
      return runLinkRetroPage({ payload: asPayload(payload) })
    },

    async compareTeams(payload: unknown) {
      return runCompareTeams({ payload: asPayload(payload) })
    },
  }
}

const methods = createProjectPageMethods()

export const projectPage = makeResolver({
  getDashboard: ({ payload }: { payload: unknown }) => methods.getDashboard(payload),
  findResolverForPattern: ({ payload }: { payload: unknown }) =>
    methods.findResolverForPattern(payload),
  addRetroAction: ({ payload }: { payload: unknown }) => methods.addRetroAction(payload),
  linkRetroPage: ({ payload }: { payload: unknown }) => methods.linkRetroPage(payload),
  compareTeams: ({ payload }: { payload: unknown }) => methods.compareTeams(payload),
})
