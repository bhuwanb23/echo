import { z } from 'zod'

import { computeTeamHealth } from '../engine/healthScore.js'
import { HealthScoreSchema } from '../types/index.js'
import type { HandlerEvent } from '../types/index.js'

import { parsePayload, resolveDeps } from './shared.js'
import type { ActionDeps } from './shared.js'

/** Action 8 (§4.2): health from latest patterns, trended vs the previously
 * persisted score (which this call then replaces). */

export const GetTeamHealthInputSchema = z.object({
  teamId: z.string().min(1),
})
export type GetTeamHealthInput = z.infer<typeof GetTeamHealthInputSchema>

export const GetTeamHealthOutputSchema = z.object({
  healthScore: HealthScoreSchema,
  trend: z.enum(['improving', 'declining', 'stable']),
  previousScore: z.number().nullable(),
})
export type GetTeamHealthOutput = z.infer<typeof GetTeamHealthOutputSchema>

export function createGetTeamHealthHandler(depsInput?: Partial<ActionDeps>) {
  const deps = resolveDeps(depsInput)
  return async (event: HandlerEvent): Promise<GetTeamHealthOutput> => {
    const input = parsePayload(GetTeamHealthInputSchema, event)
    const previous = await deps.storage.getLatestHealth(input.teamId)
    const patterns = await deps.storage.getLatestPatterns(input.teamId) ?? []
    const healthScore = computeTeamHealth(input.teamId, patterns, deps.nowIso())
    const trend =
      previous === null
        ? 'stable'
        : healthScore.score > previous.score
          ? 'improving'
          : healthScore.score < previous.score
            ? 'declining'
            : 'stable'
    await deps.storage.setLatestHealth(input.teamId, healthScore)
    return GetTeamHealthOutputSchema.parse({
      healthScore,
      trend,
      previousScore: previous?.score ?? null,
    })
  }
}

export const getTeamHealth = createGetTeamHealthHandler()
