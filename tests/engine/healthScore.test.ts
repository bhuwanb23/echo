import { describe, expect, it } from 'vitest'

import { computeHealthScore, computeTeamHealth } from '../../src/engine/healthScore.js'

import { ISO, validPattern } from '../types/fixtures.js'

describe('computeHealthScore (locked §13)', () => {
  it('returns 100 with no active patterns', () => {
    expect(computeHealthScore([])).toBe(100)
  })

  it('applies severity penalties critical/high/medium', () => {
    expect(
      computeHealthScore([
        { severity: 'critical', trend: 'stable' },
        { severity: 'high', trend: 'stable' },
        { severity: 'medium', trend: 'stable' },
      ]),
    ).toBe(100 - 20 - 12 - 6)
  })

  it('applies trend modifiers worsening -3 / improving +2 / stable & new 0', () => {
    expect(computeHealthScore([{ severity: 'medium', trend: 'worsening' }])).toBe(100 - 6 - 3)
    expect(computeHealthScore([{ severity: 'medium', trend: 'improving' }])).toBe(100 - 6 + 2)
    expect(computeHealthScore([{ severity: 'medium', trend: 'new' }])).toBe(100 - 6)
  })

  // §8.2 exact cases.
  it('one critical pattern → 80; critical + worsening → 77', () => {
    expect(computeHealthScore([{ severity: 'critical', trend: 'stable' }])).toBe(80)
    expect(computeHealthScore([{ severity: 'critical', trend: 'worsening' }])).toBe(77)
  })

  it('all 8 patterns critical + worsening → 0 (clamped)', () => {
    const eight = Array.from({ length: 8 }, () => ({
      severity: 'critical' as const,
      trend: 'worsening' as const,
    }))
    expect(computeHealthScore(eight)).toBe(0)
  })

  it('one improving pattern → 96 per locked §13 (severity penalty + trend bonus)', () => {
    // §8.2 text says 102→100, but §13 (the locked algorithm) applies the
    // severity penalty first: medium improving = 100 − 6 + 2 = 96.
    expect(computeHealthScore([{ severity: 'medium', trend: 'improving' }])).toBe(96)
  })

  it('clamps to [0, 100]', () => {
    const manyCritical = Array.from({ length: 10 }, () => ({
      severity: 'critical' as const,
      trend: 'worsening' as const,
    }))
    expect(computeHealthScore(manyCritical)).toBe(0)
    expect(computeHealthScore([{ severity: 'medium', trend: 'improving' }])).toBeLessThanOrEqual(
      100,
    )
  })
})

describe('computeTeamHealth (Phase 1 HealthScore)', () => {
  it('builds breakdown from active patterns only and clamps score', () => {
    const health = computeTeamHealth(
      'horizon',
      [
        validPattern({ severity: 'critical', trend: 'worsening', active: true }),
        validPattern({
          patternId: 'velocity-decay',
          severity: 'medium',
          trend: 'improving',
          active: true,
        }),
        validPattern({
          patternId: 'bottleneck-person',
          severity: 'high',
          trend: 'stable',
          active: false,
        }),
      ],
      ISO,
    )
    expect(health.teamId).toBe('horizon')
    expect(health.computedAt).toBe(ISO)
    expect(health.breakdown).toHaveLength(2)
    expect(health.breakdown[0]).toEqual({
      patternId: 'recurring-external-blocker',
      severity: 'critical',
      trend: 'worsening',
      deduction: 23,
    })
    expect(health.breakdown[1]?.deduction).toBe(4)
    expect(health.score).toBe(100 - 23 - 4)
  })

  it('returns 100 with empty breakdown when no patterns are active', () => {
    const health = computeTeamHealth('horizon', [validPattern({ active: false })], ISO)
    expect(health.score).toBe(100)
    expect(health.breakdown).toEqual([])
  })
})
