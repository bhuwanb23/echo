import { z } from 'zod'

import { computeTeamHealth } from '../engine/healthScore.js'
import { TeamHealthComparisonSchema } from '../types/index.js'
import type { HandlerEvent, TeamHealthComparison } from '../types/index.js'

import {
  parsePayload,
  resolveDeps,
  sortPatterns,
  stringListSchema,
} from './shared.js'
import type { ActionDeps } from './shared.js'

/** Action 9 (§4.2): side-by-side health comparison, worst team first. */

const TeamIdsSchema = stringListSchema
  .transform((ids) => [...new Set(ids)])
  .pipe(z.array(z.string().min(1)).min(1).max(5))

export const CompareTeamsInputSchema = z.object({
  teamIds: TeamIdsSchema,
})
export type CompareTeamsInput = z.infer<typeof CompareTeamsInputSchema>

export const CompareTeamsOutputSchema = z.object({
  comparison: z.array(TeamHealthComparisonSchema),
})
export type CompareTeamsOutput = z.infer<typeof CompareTeamsOutputSchema>

export function createCompareTeamsHandler(depsInput?: Partial<ActionDeps>) {
  const deps = resolveDeps(depsInput)
  return async (event: HandlerEvent): Promise<CompareTeamsOutput> => {
    const input = parsePayload(CompareTeamsInputSchema, event)
    const now = deps.nowIso()
    const registry = await deps.storage.getTeamRegistry() ?? []

    const comparison: TeamHealthComparison[] = []
    for (const teamId of input.teamIds) {
      const patterns = await deps.storage.getLatestPatterns(teamId) ?? []
      const health = computeTeamHealth(teamId, patterns, now)
      const active = patterns.filter((pattern) => pattern.active)
      const registeredName = registry.find((entry) => entry.teamId === teamId)?.teamName
      comparison.push(
        TeamHealthComparisonSchema.parse({
          teamId,
          teamName:
            registeredName !== undefined && registeredName !== ''
              ? registeredName
              : teamId,
          healthScore: health.score,
          patternCount: active.length,
          topPattern: sortPatterns(active)[0]?.patternId ?? null,
        }),
      )
    }

    comparison.sort((a, b) => {
      if (a.healthScore !== b.healthScore) return a.healthScore - b.healthScore
      return a.teamId.localeCompare(b.teamId)
    })

    return CompareTeamsOutputSchema.parse({ comparison })
  }
}

export const compareTeams = createCompareTeamsHandler()
