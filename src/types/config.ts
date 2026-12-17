import { z } from 'zod'

const sprintRatio = (): z.ZodNumber => z.number().min(0).max(1)

/**
 * Phase 1 canonical thresholds, merged with retained optional per-pattern
 * overrides from full-scope (used only when set; Phase 1 fields win otherwise).
 */
export const PatternThresholdsSchema = z.object({
  minSprintsForPattern: z.number().int().nonnegative().default(3),
  criticalSprintRatio: sprintRatio().default(0.75),
  highSprintRatio: sprintRatio().default(0.5),
  lateCompletionThreshold: sprintRatio().default(0.6),
  lateWindowPercent: sprintRatio().default(0.2),
  // Retained full-scope overrides (optional)
  recurringBlocker: z.number().int().nonnegative().optional(),
  chronicInjection: z.number().int().nonnegative().optional(),
  velocityDecaySprints: z.number().int().nonnegative().optional(),
  bottleneckPerson: z.number().int().nonnegative().optional(),
  carryOverSprints: z.number().int().nonnegative().optional(),
  lateCompletionPct: z.number().min(0).max(100).optional(),
  dependencyConcentration: z.number().int().nonnegative().optional(),
})
export type PatternThresholds = z.infer<typeof PatternThresholdsSchema>

export const DEFAULT_PATTERN_THRESHOLDS: PatternThresholds = PatternThresholdsSchema.parse({})

export const VelocityMetricSchema = z.enum(['points', 'count'])
export type VelocityMetric = z.infer<typeof VelocityMetricSchema>

/** Phase 1 canonical shape, plus retained full-scope alerting fields. */
export const TeamConfigSchema = z.object({
  teamId: z.string().min(1),
  boardId: z.number().int().nonnegative(),
  sprintLookback: z.number().int().min(4).max(12).default(8),
  velocityMetric: VelocityMetricSchema,
  thresholds: PatternThresholdsSchema,
  retroPageId: z.string().nullable(),
  enabled: z.boolean(),
  // Retained full-scope fields
  retroConfluenceSpaceKey: z.string().nullable(),
  echoTrackingIssueKey: z.string().nullable(),
  scrumMasterAccountId: z.string().nullable(),
})
export type TeamConfig = z.infer<typeof TeamConfigSchema>

export function createDefaultTeamConfig(teamId: string, boardId: number): TeamConfig {
  return TeamConfigSchema.parse({
    teamId,
    boardId,
    sprintLookback: 8,
    velocityMetric: 'count',
    thresholds: { ...DEFAULT_PATTERN_THRESHOLDS },
    retroPageId: null,
    enabled: true,
    retroConfluenceSpaceKey: null,
    echoTrackingIssueKey: null,
    scrumMasterAccountId: null,
  })
}
