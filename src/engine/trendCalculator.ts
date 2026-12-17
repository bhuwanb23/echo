import type { PatternTrend } from '../types/index.js'

/**
 * Trend calculator (§3.6). Pure: compares the mean of the most recent
 * `windowSize` values against the mean of the prior `windowSize` values.
 * An all-zero series yields 'stable' here — callers that fire a pattern
 * for the first time decide 'new' themselves (see patternDetector).
 */
export function computeTrend(values: readonly number[], windowSize = 4): PatternTrend {
  const recent = values.slice(-windowSize)
  const prior = values.slice(-2 * windowSize, -windowSize)
  const recentAvg = mean(recent)
  const priorAvg = mean(prior)
  if (priorAvg === 0 && recentAvg > 0) return 'new'
  if (recentAvg > priorAvg * 1.1) return 'worsening'
  if (recentAvg < priorAvg * 0.9) return 'improving'
  return 'stable'
}

function mean(values: readonly number[]): number {
  if (values.length === 0) return 0
  return values.reduce((sum, value) => sum + value, 0) / values.length
}
