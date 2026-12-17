import { describe, expect, it } from 'vitest'

import { forecastSprintCompletion } from '../../src/engine/forecast.js'
import type { DetectedPattern } from '../../src/types/index.js'

import { ISO, sprintSeries, validPattern } from '../types/fixtures.js'

function ratesSeries(rates: number[]): ReturnType<typeof sprintSeries> {
  return sprintSeries(rates.length, (i) => ({ completionRate: rates[i] as number }))
}

describe('forecastSprintCompletion (§3.5)', () => {
  it('baseline is the mean completionRate (percent) over the last 8 snapshots', () => {
    const snapshots = ratesSeries([0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1.0])
    const forecast = forecastSprintCompletion(snapshots, [], ISO)
    // Last 8 rates: 0.3..1.0 → mean 0.65 → 65
    expect(forecast.baselineRate).toBeCloseTo(65)
    expect(forecast.predictedCompletionRate).toBeCloseTo(65)
    expect(forecast.confidence).toBe('high')
    expect(forecast.riskFactors).toEqual([])
    expect(forecast.computedAt).toBe(ISO)
  })

  it('confidence tiers: 8 high, 5–7 medium, <5 low', () => {
    expect(forecastSprintCompletion(ratesSeries([0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5]), [], ISO).confidence).toBe('high')
    expect(forecastSprintCompletion(ratesSeries([0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5]), [], ISO).confidence).toBe('medium')
    expect(forecastSprintCompletion(ratesSeries([0.5, 0.5, 0.5, 0.5, 0.5]), [], ISO).confidence).toBe('medium')
    expect(forecastSprintCompletion(ratesSeries([0.5, 0.5, 0.5, 0.5]), [], ISO).confidence).toBe('low')
    expect(forecastSprintCompletion([], [], ISO).confidence).toBe('low')
    expect(forecastSprintCompletion([], [], ISO).baselineRate).toBe(0)
  })

  it('applies each penalty and the improving bonus', () => {
    const snapshots = ratesSeries([0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8])
    const patterns: DetectedPattern[] = [
      validPattern({ patternId: 'velocity-decay' }),
      validPattern({ patternId: 'carry-over-cascade' }),
      validPattern({ patternId: 'carry-over-cascade' }),
      validPattern({ patternId: 'late-completion-clustering', trend: 'worsening' }),
      validPattern({ patternId: 'recurring-external-blocker' }),
      validPattern({ patternId: 'retro-not-followed' }),
      validPattern({ patternId: 'dependency-concentration', trend: 'improving' }),
      validPattern({ patternId: 'chronic-scope-injection', trend: 'improving' }),
    ]
    const forecast = forecastSprintCompletion(snapshots, patterns, ISO)
    // 80 -15 -10 -8 -7 -10 +3 +3 = 36
    expect(forecast.predictedCompletionRate).toBeCloseTo(36)
    expect(forecast.riskFactors).toHaveLength(6)
  })

  it('single carry-over instance and stable late-clustering incur no penalty; inactive patterns ignored', () => {
    const snapshots = ratesSeries([0.8, 0.8, 0.8, 0.8, 0.8])
    const patterns: DetectedPattern[] = [
      validPattern({ patternId: 'carry-over-cascade' }),
      validPattern({ patternId: 'late-completion-clustering', trend: 'stable' }),
      validPattern({ patternId: 'velocity-decay', active: false }),
    ]
    const forecast = forecastSprintCompletion(snapshots, patterns, ISO)
    expect(forecast.predictedCompletionRate).toBeCloseTo(80)
    expect(forecast.riskFactors).toEqual([])
  })

  it('clamps prediction to [5, 95]', () => {
    const low = forecastSprintCompletion(
      ratesSeries([0.1, 0.1, 0.1, 0.1, 0.1]),
      [
        validPattern({ patternId: 'velocity-decay' }),
        validPattern({ patternId: 'retro-not-followed' }),
        validPattern({ patternId: 'recurring-external-blocker' }),
      ],
      ISO,
    )
    expect(low.predictedCompletionRate).toBe(5)

    const high = forecastSprintCompletion(
      ratesSeries([1, 1, 1, 1, 1, 1, 1, 1]),
      [
        validPattern({ patternId: 'velocity-decay', trend: 'improving' }),
        validPattern({ patternId: 'dependency-concentration', trend: 'improving' }),
      ],
      ISO,
    )
    // velocity-decay penalty still applies (-15) but improving bonuses +6 → 91
    expect(high.predictedCompletionRate).toBeCloseTo(91)
    const clampedHigh = forecastSprintCompletion(
      ratesSeries([1, 1, 1, 1, 1, 1, 1, 1]),
      [validPattern({ trend: 'improving' })],
      ISO,
    )
    expect(clampedHigh.predictedCompletionRate).toBe(95)
  })

  it('defaults computedAt to now when not injected', () => {
    const forecast = forecastSprintCompletion(ratesSeries([0.5]), [])
    expect(forecast.computedAt).toMatch(/^\d{4}-\d{2}-\d{2}T/)
  })
})
