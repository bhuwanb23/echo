import { describe, expect, it } from 'vitest'

import { computeTrend } from '../../src/engine/trendCalculator.js'

describe('computeTrend (§3.6)', () => {
  it('worsening when recent mean exceeds prior mean by >10%', () => {
    expect(computeTrend([1, 1, 1, 1, 2, 2, 2, 2])).toBe('worsening')
    expect(computeTrend([10, 10, 10, 10, 11.01, 11.01, 11.01, 11.01])).toBe('worsening')
  })

  it('improving when recent mean is <90% of prior mean', () => {
    expect(computeTrend([2, 2, 2, 2, 1, 1, 1, 1])).toBe('improving')
  })

  it('new when prior window is all zero and recent is positive', () => {
    expect(computeTrend([0, 0, 0, 0, 1, 1, 1, 1])).toBe('new')
    expect(computeTrend([5])).toBe('new')
    expect(computeTrend([0, 0, 1, 1, 1, 1])).toBe('new')
  })

  it('stable within the ±10% band, at exactly ±10%, and for all-zero series', () => {
    expect(computeTrend([2, 2, 2, 2, 2, 2, 2, 2])).toBe('stable')
    expect(computeTrend([10, 10, 10, 10, 11, 11, 11, 11])).toBe('stable')
    expect(computeTrend([10, 10, 10, 10, 9, 9, 9, 9])).toBe('stable')
    expect(computeTrend([0, 0, 0, 0, 0, 0, 0, 0])).toBe('stable')
    expect(computeTrend([])).toBe('stable')
  })

  it('honours a custom window size', () => {
    expect(computeTrend([1, 1, 3, 3], 2)).toBe('worsening')
    expect(computeTrend([3, 3, 1, 1], 2)).toBe('improving')
  })
})
