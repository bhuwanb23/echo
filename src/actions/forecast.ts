import { z } from 'zod'

import { forecastSprintCompletion } from '../engine/forecast.js'
import { DetectedPatternSchema, SprintForecastSchema } from '../types/index.js'
import type { HandlerEvent } from '../types/index.js'

import {
  enumerateTeamSnapshots,
  parsePayload,
  resolveDeps,
} from './shared.js'
import type { ActionDeps } from './shared.js'

/** Action 5 (§4.2): forecast from stored snapshots + latest patterns. */

export const GetSprintForecastInputSchema = z.object({
  teamId: z.string().min(1),
  boardId: z.number().int().nonnegative(),
})
export type GetSprintForecastInput = z.infer<typeof GetSprintForecastInputSchema>

export const GetSprintForecastOutputSchema = z.object({
  forecast: SprintForecastSchema,
  currentPatterns: z.array(DetectedPatternSchema),
})
export type GetSprintForecastOutput = z.infer<typeof GetSprintForecastOutputSchema>

export function createGetSprintForecastHandler(depsInput?: Partial<ActionDeps>) {
  const deps = resolveDeps(depsInput)
  return async (event: HandlerEvent): Promise<GetSprintForecastOutput> => {
    const input = parsePayload(GetSprintForecastInputSchema, event)
    const snapshots = await enumerateTeamSnapshots(deps, input.teamId, input.boardId)
    const currentPatterns = await deps.storage.getLatestPatterns(input.teamId) ?? []
    const forecast = forecastSprintCompletion(snapshots, currentPatterns, deps.nowIso())
    return GetSprintForecastOutputSchema.parse({ forecast, currentPatterns })
  }
}

export const getSprintForecast = createGetSprintForecastHandler()
