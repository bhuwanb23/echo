import { z } from 'zod'

import { PatternSeveritySchema, PatternTrendSchema, PatternTypeSchema } from './pattern.js'

/** Proposed shape (brief lists the type only): mirrors locked §13 penalties.
 * `deduction` is the net points removed for this pattern (severity + trend). */
export const ScoreDeductionSchema = z.object({
  patternId: PatternTypeSchema,
  severity: PatternSeveritySchema,
  trend: PatternTrendSchema,
  deduction: z.number(),
})
export type ScoreDeduction = z.infer<typeof ScoreDeductionSchema>

export const HealthScoreSchema = z.object({
  teamId: z.string().min(1),
  score: z.number().int().min(0).max(100),
  breakdown: z.array(ScoreDeductionSchema),
  computedAt: z.iso.datetime(),
})
export type HealthScore = z.infer<typeof HealthScoreSchema>

/** Phase 4 compareTeams row (§4.2 Action 9). */
export const TeamHealthComparisonSchema = z.object({
  teamId: z.string().min(1),
  teamName: z.string(),
  healthScore: z.number().int().min(0).max(100),
  patternCount: z.number().int().nonnegative(),
  topPattern: PatternTypeSchema.nullable(),
})
export type TeamHealthComparison = z.infer<typeof TeamHealthComparisonSchema>
