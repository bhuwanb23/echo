import type {
  DetectedPattern,
  SprintForecast,
  SprintSnapshot,
} from '../types/index.js'
import { SprintForecastSchema } from '../types/index.js'

/**
 * Forecast engine (§3.5). Pure: baseline = mean completionRate over the
 * last 8 snapshots; pattern penalties/bonuses applied per ACTIVE pattern
 * instance; result clamped to [5, 95] percent. Rates are percent (0–100),
 * unlike SprintSnapshot.completionRate (0–1).
 */

const PENALTY_VELOCITY_DECAY = 15
const PENALTY_CARRY_OVER_CASCADE = 10
const PENALTY_LATE_CLUSTERING_WORSENING = 8
const PENALTY_RECURRING_BLOCKER = 7
const PENALTY_RETRO_NOT_FOLLOWED = 10
const BONUS_IMPROVING_PER_PATTERN = 3

function confidenceFor(snapshotCount: number): SprintForecast['confidence'] {
  if (snapshotCount >= 8) return 'high'
  if (snapshotCount >= 5) return 'medium'
  return 'low'
}

export function forecastSprintCompletion(
  snapshots: readonly SprintSnapshot[],
  patterns: readonly DetectedPattern[],
  computedAt: string = new Date().toISOString(),
): SprintForecast {
  const window = snapshots.slice(-8)
  const baselineRate =
    window.length === 0
      ? 0
      : (window.reduce((sum, s) => sum + s.completionRate, 0) / window.length) * 100

  const active = patterns.filter((pattern) => pattern.active)
  const riskFactors: string[] = []
  let predicted = baselineRate

  if (active.some((p) => p.patternId === 'velocity-decay')) {
    predicted -= PENALTY_VELOCITY_DECAY
    riskFactors.push('Velocity decay pattern active (-15%)')
  }
  const cascadeCount = active.filter((p) => p.patternId === 'carry-over-cascade').length
  if (cascadeCount >= 2) {
    predicted -= PENALTY_CARRY_OVER_CASCADE
    riskFactors.push(`Carry-over cascade on ${cascadeCount} issues (-10%)`)
  }
  if (
    active.some(
      (p) => p.patternId === 'late-completion-clustering' && p.trend === 'worsening',
    )
  ) {
    predicted -= PENALTY_LATE_CLUSTERING_WORSENING
    riskFactors.push('Late completion clustering worsening (-8%)')
  }
  if (active.some((p) => p.patternId === 'recurring-external-blocker')) {
    predicted -= PENALTY_RECURRING_BLOCKER
    riskFactors.push('Recurring external blocker active (-7%)')
  }
  if (active.some((p) => p.patternId === 'retro-not-followed')) {
    predicted -= PENALTY_RETRO_NOT_FOLLOWED
    riskFactors.push('Retro action not followed through (-10%)')
  }

  const improvingCount = active.filter((p) => p.trend === 'improving').length
  if (improvingCount > 0) {
    predicted += BONUS_IMPROVING_PER_PATTERN * improvingCount
    riskFactors.push(`${improvingCount} pattern(s) improving (+3% each)`)
  }

  const clamped = Math.max(5, Math.min(95, predicted))
  return SprintForecastSchema.parse({
    predictedCompletionRate: clamped,
    confidence: confidenceFor(window.length),
    riskFactors,
    baselineRate,
    computedAt,
  })
}
