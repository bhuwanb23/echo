import { z } from 'zod'

import {
  DetectedPatternSchema,
  PatternEvidenceSchema,
  PatternTypeSchema,
  RetroActionSchema,
} from '../types/index.js'
import type { HandlerEvent } from '../types/index.js'
import { EchoError } from '../utils/errors.js'

import { parsePayload, resolveDeps, sortPatterns } from './shared.js'
import type { ActionDeps } from './shared.js'

/** Action 3 (§4.2): one pattern (highest-ranked instance) + evidence + retros. */

export const GetPatternDetailInputSchema = z.object({
  teamId: z.string().min(1),
  patternId: PatternTypeSchema,
})
export type GetPatternDetailInput = z.infer<typeof GetPatternDetailInputSchema>

export const GetPatternDetailOutputSchema = z.object({
  pattern: DetectedPatternSchema,
  fullEvidence: z.array(PatternEvidenceSchema),
  relatedRetroActions: z.array(RetroActionSchema),
})
export type GetPatternDetailOutput = z.infer<typeof GetPatternDetailOutputSchema>

export function createGetPatternDetailHandler(depsInput?: Partial<ActionDeps>) {
  const deps = resolveDeps(depsInput)
  return async (event: HandlerEvent): Promise<GetPatternDetailOutput> => {
    const input = parsePayload(GetPatternDetailInputSchema, event)
    const latest = await deps.storage.getLatestPatterns(input.teamId) ?? []
    const pattern = sortPatterns(latest).find((p) => p.patternId === input.patternId)
    if (pattern === undefined) {
      throw new EchoError(
        `No ${input.patternId} pattern found for team ${input.teamId}`,
        'NOT_FOUND',
        { teamId: input.teamId, patternId: input.patternId },
      )
    }
    const retroActions = await deps.storage.getRetroActions(input.teamId) ?? []
    return GetPatternDetailOutputSchema.parse({
      pattern,
      fullEvidence: pattern.evidence,
      relatedRetroActions: retroActions.filter(
        (action) => action.patternId === input.patternId,
      ),
    })
  }
}

export const getPatternDetail = createGetPatternDetailHandler()
