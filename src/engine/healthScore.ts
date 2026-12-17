import type {
  DetectedPattern,
  HealthScore,
  PatternSeverity,
  PatternTrend,
  ScoreDeduction,
} from '../types/index.js'
import { HealthScoreSchema } from '../types/index.js'

export interface HealthPatternInput {
  severity: PatternSeverity
  trend: PatternTrend
}

const SEVERITY_PENALTY: Record<PatternSeverity, number> = {
  critical: 20,
  high: 12,
  medium: 6,
}

function trendModifier(trend: PatternTrend): number {
  if (trend === 'worsening') return 3
  if (trend === 'improving') return -2
  return 0
}

function deductionFor(pattern: HealthPatternInput): number {
  return SEVERITY_PENALTY[pattern.severity] + trendModifier(pattern.trend)
}

/**
 * Locked §13 algorithm:
 * score = 100 - sum(penalties); worsening -3, improving +2; clamp [0, 100].
 */
export function computeHealthScore(patterns: readonly HealthPatternInput[]): number {
  let score = 100
  for (const pattern of patterns) {
    score -= deductionFor(pattern)
  }
  return Math.max(0, Math.min(100, score))
}

/**
 * Phase 1 HealthScore builder. Pure: `computedAt` is injected by the caller.
 * One ScoreDeduction per active pattern; validated via HealthScoreSchema.
 */
export function computeTeamHealth(
  teamId: string,
  patterns: readonly DetectedPattern[],
  computedAt: string,
): HealthScore {
  const breakdown: ScoreDeduction[] = patterns
    .filter((pattern) => pattern.active)
    .map((pattern) => ({
      patternId: pattern.patternId,
      severity: pattern.severity,
      trend: pattern.trend,
      deduction: deductionFor(pattern),
    }))

  const deductionTotal = breakdown.reduce((sum, entry) => sum + entry.deduction, 0)
  const score = Math.max(0, Math.min(100, 100 - deductionTotal))

  return HealthScoreSchema.parse({ teamId, score, breakdown, computedAt })
}
