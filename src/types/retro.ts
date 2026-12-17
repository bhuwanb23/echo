import { z } from 'zod'

import { PatternTypeSchema } from './pattern.js'

/** Phase 1 canonical shape, plus retained ownerAccountId (Confluence parser). */
export const RetroActionSchema = z.object({
  sprintId: z.string().min(1),
  patternId: PatternTypeSchema,
  actionText: z.string(),
  createdAt: z.iso.datetime(),
  resolvedAt: z.iso.datetime().nullable(),
  linkedPageId: z.string().nullable(),
  ownerAccountId: z.string().nullable(),
})
export type RetroAction = z.infer<typeof RetroActionSchema>
