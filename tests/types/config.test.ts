import { describe, expect, it } from 'vitest'

import {
  DEFAULT_PATTERN_THRESHOLDS,
  PatternThresholdsSchema,
  TeamConfigSchema,
  createDefaultTeamConfig,
} from '../../src/types/index.js'

describe('PatternThresholds / TeamConfig', () => {
  it('applies Phase 1 defaults when parsing empty thresholds', () => {
    expect(PatternThresholdsSchema.parse({})).toEqual({
      minSprintsForPattern: 3,
      criticalSprintRatio: 0.75,
      highSprintRatio: 0.5,
      lateCompletionThreshold: 0.6,
      lateWindowPercent: 0.2,
    })
    expect(DEFAULT_PATTERN_THRESHOLDS.minSprintsForPattern).toBe(3)
  })

  it('rejects ratios outside 0–1', () => {
    expect(() => PatternThresholdsSchema.parse({ criticalSprintRatio: 1.5 })).toThrow()
    expect(() => PatternThresholdsSchema.parse({ lateWindowPercent: -0.1 })).toThrow()
  })

  it('factory builds a valid default config (lookback 8, count velocity)', () => {
    const config = createDefaultTeamConfig('horizon', 7)
    expect(TeamConfigSchema.parse(config)).toEqual(config)
    expect(config.sprintLookback).toBe(8)
    expect(config.velocityMetric).toBe('count')
    expect(config.enabled).toBe(true)
    expect(config.echoTrackingIssueKey).toBeNull()
  })

  it('rejects sprintLookback outside 4–12 and bad velocityMetric', () => {
    const base = createDefaultTeamConfig('horizon', 7)
    expect(() => TeamConfigSchema.parse({ ...base, sprintLookback: 3 })).toThrow()
    expect(() => TeamConfigSchema.parse({ ...base, sprintLookback: 20 })).toThrow()
    expect(() =>
      TeamConfigSchema.parse({ ...base, velocityMetric: 'banana' as typeof base.velocityMetric }),
    ).toThrow()
  })
})
