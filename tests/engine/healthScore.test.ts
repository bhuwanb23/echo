import { describe, expect, it } from 'vitest'

import { computeHealthScore } from '../../src/engine/healthScore.js'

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
