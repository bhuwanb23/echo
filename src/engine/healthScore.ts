import type { PatternSeverity, PatternTrend } from '../types/index.js'

export interface HealthPatternInput {
  severity: PatternSeverity
  trend: PatternTrend
}

const SEVERITY_PENALTY: Record<PatternSeverity, number> = {
  critical: 20,
  high: 12,
  medium: 6,
}

/**
 * Locked §13 algorithm:
 * score = 100 - sum(penalties); worsening -3, improving +2; clamp [0, 100].
 */
export function computeHealthScore(patterns: readonly HealthPatternInput[]): number {
  let score = 100
  for (const pattern of patterns) {
    score -= SEVERITY_PENALTY[pattern.severity]
    if (pattern.trend === 'worsening') {
      score -= 3
    } else if (pattern.trend === 'improving') {
      score += 2
    }
  }
  return Math.max(0, Math.min(100, score))
}
