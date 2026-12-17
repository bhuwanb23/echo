import { z } from 'zod'

import { DetectedPatternSchema, PatternSeveritySchema } from '../types/index.js'
import type { HandlerEvent } from '../types/index.js'

import { parsePayload, resolveDeps, sortPatterns } from './shared.js'
import type { ActionDeps } from './shared.js'

/** Action 2 (§4.2): latest (or per-sprint history) patterns, filtered+sorted. */

export const GetPatternsInputSchema = z.object({
  teamId: z.string().min(1),
  sprintId: z.string().min(1).optional(),
  severityFilter: PatternSeveritySchema.optional(),
  limit: z.number().int().positive().optional(),
})
export type GetPatternsInput = z.infer<typeof GetPatternsInputSchema>

export const GetPatternsOutputSchema = z.object({
  patterns: z.array(DetectedPatternSchema),
  teamId: z.string(),
  generatedAt: z.iso.datetime(),
})
export type GetPatternsOutput = z.infer<typeof GetPatternsOutputSchema>

const DEFAULT_LIMIT = 10

export function createGetPatternsHandler(depsInput?: Partial<ActionDeps>) {
  const deps = resolveDeps(depsInput)
  return async (event: HandlerEvent): Promise<GetPatternsOutput> => {
    const input = parsePayload(GetPatternsInputSchema, event)
    const stored =
      input.sprintId !== undefined
        ? await deps.storage.getPatternHistory(input.teamId, input.sprintId)
        : await deps.storage.getLatestPatterns(input.teamId)
    const all = stored ?? []
    const filtered =
      input.severityFilter === undefined
        ? all
        : all.filter((pattern) => pattern.severity === input.severityFilter)
    const sorted = sortPatterns(filtered)
    const limited = sorted.slice(0, input.limit ?? DEFAULT_LIMIT)
    return GetPatternsOutputSchema.parse({
      patterns: limited,
      teamId: input.teamId,
      generatedAt: deps.nowIso(),
    })
  }
}

export const getPatterns = createGetPatternsHandler()
