import { z } from 'zod'

import { PatternSeveritySchema, PatternTrendSchema, PatternTypeSchema } from './pattern.js'

/**
 * Proactive RESPOND notification record (Phase 5 §5.1 step j). Forge has no
 * backend API for a scheduled function to message a user (`rovo.open` is a
 * UI-bridge API needing a live session; scheduled triggers run with no
 * principal), so the scanner persists this record — the exact payload that
 * would be sent — and logs it. A future UI surface can deliver it.
 */
export const NotificationPatternSummarySchema = z.object({
  patternId: PatternTypeSchema,
  severity: PatternSeveritySchema,
  trend: PatternTrendSchema,
})
export type NotificationPatternSummary = z.infer<typeof NotificationPatternSummarySchema>

export const NotificationRecordSchema = z.object({
  teamId: z.string().min(1),
  recipientAccountId: z.string().min(1),
  sprintId: z.string().min(1),
  createdAt: z.iso.datetime(),
  healthScore: z.number().int().min(0).max(100),
  predictedCompletionRate: z.number().min(0).max(100),
  activePatterns: z.array(NotificationPatternSummarySchema),
  message: z.string(),
})
export type NotificationRecord = z.infer<typeof NotificationRecordSchema>
