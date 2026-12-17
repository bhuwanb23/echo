import { z } from 'zod'

export const ForecastConfidenceSchema = z.enum(['low', 'medium', 'high'])
export type ForecastConfidence = z.infer<typeof ForecastConfidenceSchema>

/**
 * Sprint completion forecast (§3.5). Rates are PERCENT on a 0–100 scale
 * (unlike SprintSnapshot.completionRate, which is a 0–1 ratio). The engine
 * clamps predictedCompletionRate to [5, 95].
 */
export const SprintForecastSchema = z.object({
  predictedCompletionRate: z.number().min(0).max(100),
  confidence: ForecastConfidenceSchema,
  riskFactors: z.array(z.string()),
  baselineRate: z.number().min(0).max(100),
  computedAt: z.iso.datetime(),
})
export type SprintForecast = z.infer<typeof SprintForecastSchema>
