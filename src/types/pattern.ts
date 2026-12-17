import { z } from 'zod'

export const PATTERN_TYPES = [
  'recurring-external-blocker',
  'chronic-scope-injection',
  'retro-not-followed',
  'velocity-decay',
  'bottleneck-person',
  'carry-over-cascade',
  'late-completion-clustering',
  'dependency-concentration',
] as const

export const PatternTypeSchema = z.enum(PATTERN_TYPES)
export type PatternType = z.infer<typeof PatternTypeSchema>

export const PatternSeveritySchema = z.enum(['critical', 'high', 'medium'])
export type PatternSeverity = z.infer<typeof PatternSeveritySchema>

export const PatternTrendSchema = z.enum(['worsening', 'improving', 'stable', 'new'])
export type PatternTrend = z.infer<typeof PatternTrendSchema>

export const PatternEvidenceSchema = z.object({
  sprintId: z.string().min(1),
  sprintName: z.string(),
  detail: z.string(),
  metric: z.number().nullable(),
})
export type PatternEvidence = z.infer<typeof PatternEvidenceSchema>

export const TrendDetailSchema = z.object({
  firstHalfCount: z.number().int().nonnegative(),
  secondHalfCount: z.number().int().nonnegative(),
})
export type TrendDetail = z.infer<typeof TrendDetailSchema>

export const ActionPathPersonSchema = z.object({
  accountId: z.string(),
  name: z.string(),
  role: z.string(),
  teamName: z.string(),
})
export type ActionPathPerson = z.infer<typeof ActionPathPersonSchema>

export const ActionPathIssueSchema = z.object({
  key: z.string(),
  summary: z.string(),
})
export type ActionPathIssue = z.infer<typeof ActionPathIssueSchema>

export const ActionPathSchema = z.object({
  people: z.array(ActionPathPersonSchema),
  issues: z.array(ActionPathIssueSchema),
  suggestion: z.string(),
})
export type ActionPath = z.infer<typeof ActionPathSchema>

/** Phase 1 canonical shape, merged with retained full-scope fields
 * (active, sprintCount, windowCount, trendDetail, actionPath). */
export const DetectedPatternSchema = z.object({
  patternId: PatternTypeSchema,
  severity: PatternSeveritySchema,
  trend: PatternTrendSchema,
  title: z.string(),
  description: z.string(),
  evidence: z.array(PatternEvidenceSchema),
  affectedSprints: z.array(z.string()),
  affectedActors: z.array(z.string()),
  suggestedAction: z.string(),
  detectedAt: z.iso.datetime(),
  active: z.boolean(),
  sprintCount: z.number().int().nonnegative(),
  windowCount: z.number().int().nonnegative(),
  trendDetail: TrendDetailSchema,
  actionPath: ActionPathSchema,
})
export type DetectedPattern = z.infer<typeof DetectedPatternSchema>
