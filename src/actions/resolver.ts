import { z } from 'zod'

import { getUserManager } from '../api/teamworkGraph.js'
import { matchResolvers } from '../engine/resolverIndex.js'
import type { ResolverMatch, ResolverMatchInput } from '../engine/resolverIndex.js'
import { ResolverRecordSchema } from '../types/index.js'
import type { HandlerEvent } from '../types/index.js'
import { log } from '../utils/logger.js'

import {
  parsePayload,
  rebuildResolverIndex,
  resolveDeps,
  stringListSchema,
} from './shared.js'
import type { ActionDeps } from './shared.js'

/** Action 4 (§4.2): org-wide resolver matching over the stored index
 * (lazily rebuilt when absent), with manager refresh on the top result. */

export const FindResolverInputSchema = z.object({
  labels: stringListSchema.optional(),
  components: stringListSchema.optional(),
  projectKey: z.string().min(1).optional(),
  blockerTeamId: z.string().min(1).optional(),
  requestingTeamId: z.string().min(1),
})
export type FindResolverInput = z.infer<typeof FindResolverInputSchema>

const ResolverMatchOutputSchema = z.object({
  record: ResolverRecordSchema,
  score: z.number(),
})

export const FindResolverOutputSchema = z.object({
  resolvers: z.array(ResolverMatchOutputSchema),
  matchStrategy: z.enum(['scored', 'fallback']),
})
export type FindResolverOutput = z.infer<typeof FindResolverOutputSchema>

export function createFindResolverHandler(depsInput?: Partial<ActionDeps>) {
  const deps = resolveDeps(depsInput)
  return async (event: HandlerEvent): Promise<FindResolverOutput> => {
    const input = parsePayload(FindResolverInputSchema, event)
    const storedIndex = await deps.storage.getResolverIndex()
    const index = storedIndex ?? (await rebuildResolverIndex(deps))

    const matchInput: ResolverMatchInput = {}
    if (input.labels !== undefined) matchInput.labels = input.labels
    if (input.components !== undefined) matchInput.components = input.components
    if (input.projectKey !== undefined) matchInput.projectKey = input.projectKey
    if (input.blockerTeamId !== undefined) matchInput.blockerTeamId = input.blockerTeamId

    const matches = await matchResolvers(index, matchInput, {
      transport: deps.transport,
      requestingTeamId: input.requestingTeamId,
      nowIso: deps.nowIso(),
    })
    const matchStrategy = matches.some((m) => m.score > 0) ? 'scored' : 'fallback'

    // Refresh the top result's escalation contact (best-effort).
    const top = matches[0]
    if (top !== undefined) {
      try {
        const manager = await getUserManager(top.record.accountId, deps.transport)
        if (manager !== null) {
          const refreshed: ResolverMatch = {
            record: {
              ...top.record,
              managerId: manager.accountId,
              managerName: manager.displayName,
            },
            score: top.score,
          }
          matches[0] = refreshed
        }
      } catch (err) {
        log('warn', 'manager refresh failed; keeping stored manager', {
          accountId: top.record.accountId,
          error: err instanceof Error ? err.message : String(err),
        })
      }
    }

    return FindResolverOutputSchema.parse({ resolvers: matches, matchStrategy })
  }
}

export const findResolver = createFindResolverHandler()
