import { z } from 'zod'

import { PatternTypeSchema } from './pattern.js'

export const IssueIndexRoleSchema = z.enum([
  'blocked',
  'blocker',
  'injected',
  'carryOver',
  'lateCompleted',
])
export type IssueIndexRole = z.infer<typeof IssueIndexRoleSchema>

export const IssueIndexEntrySchema = z.object({
  patternId: PatternTypeSchema,
  role: IssueIndexRoleSchema,
  sprintId: z.string(),
  summary: z.string(),
})
export type IssueIndexEntry = z.infer<typeof IssueIndexEntrySchema>

/** Phase 1 canonical {patternIds, teamId}, merged with retained panel entries. */
export const IssueIndexValueSchema = z.object({
  patternIds: z.array(PatternTypeSchema),
  teamId: z.string(),
  entries: z.array(IssueIndexEntrySchema),
})
export type IssueIndexValue = z.infer<typeof IssueIndexValueSchema>
