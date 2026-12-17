import { z } from 'zod'

import { PatternTypeSchema, RetroActionSchema } from '../types/index.js'
import type { HandlerEvent } from '../types/index.js'

import { parsePayload, resolveDeps } from './shared.js'
import type { ActionDeps } from './shared.js'

/** Action 6 (§4.2): append a manual retro action for a team. */

export const AddRetroActionInputSchema = z.object({
  teamId: z.string().min(1),
  sprintId: z.string().min(1),
  patternId: PatternTypeSchema,
  actionText: z.string().min(1),
})
export type AddRetroActionInput = z.infer<typeof AddRetroActionInputSchema>

export const AddRetroActionOutputSchema = z.object({
  success: z.literal(true),
  retroAction: RetroActionSchema,
})
export type AddRetroActionOutput = z.infer<typeof AddRetroActionOutputSchema>

export function createAddRetroActionHandler(depsInput?: Partial<ActionDeps>) {
  const deps = resolveDeps(depsInput)
  return async (event: HandlerEvent): Promise<AddRetroActionOutput> => {
    const input = parsePayload(AddRetroActionInputSchema, event)
    const retroAction = RetroActionSchema.parse({
      sprintId: input.sprintId,
      patternId: input.patternId,
      actionText: input.actionText,
      createdAt: deps.nowIso(),
      resolvedAt: null,
      linkedPageId: null,
      ownerAccountId: null,
    })
    const existing = await deps.storage.getRetroActions(input.teamId) ?? []
    await deps.storage.setRetroActions(input.teamId, [...existing, retroAction])
    return AddRetroActionOutputSchema.parse({ success: true, retroAction })
  }
}

export const addRetroAction = createAddRetroActionHandler()
