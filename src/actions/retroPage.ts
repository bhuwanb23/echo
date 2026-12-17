import { z } from 'zod'

import { getConfluencePage, parseRetroActions } from '../api/confluence.js'
import { RetroActionSchema } from '../types/index.js'
import type { HandlerEvent, RetroAction } from '../types/index.js'

import { parsePayload, resolveDeps } from './shared.js'
import type { ActionDeps } from './shared.js'

/** Action 7 (§4.2): parse a Confluence retro page (ADF table) into stored
 * RetroAction rows linked to the page (patternId null until linked). */

export const LinkRetroPageInputSchema = z.object({
  teamId: z.string().min(1),
  sprintId: z.string().min(1),
  pageId: z.string().min(1),
})
export type LinkRetroPageInput = z.infer<typeof LinkRetroPageInputSchema>

export const LinkRetroPageOutputSchema = z.object({
  success: z.literal(true),
  parsedActions: z.array(z.string()),
})
export type LinkRetroPageOutput = z.infer<typeof LinkRetroPageOutputSchema>

export function createLinkRetroPageHandler(depsInput?: Partial<ActionDeps>) {
  const deps = resolveDeps(depsInput)
  return async (event: HandlerEvent): Promise<LinkRetroPageOutput> => {
    const input = parsePayload(LinkRetroPageInputSchema, event)
    const page = await getConfluencePage(input.pageId, deps.transport)
    const texts = parseRetroActions(page)
    const now = deps.nowIso()
    const entries: RetroAction[] = texts.map((actionText) =>
      RetroActionSchema.parse({
        sprintId: input.sprintId,
        patternId: null,
        actionText,
        createdAt: now,
        resolvedAt: null,
        linkedPageId: input.pageId,
        ownerAccountId: null,
      }),
    )
    const existing = await deps.storage.getRetroActions(input.teamId) ?? []
    await deps.storage.setRetroActions(input.teamId, [...existing, ...entries])
    return LinkRetroPageOutputSchema.parse({ success: true, parsedActions: texts })
  }
}

export const linkRetroPage = createLinkRetroPageHandler()
