import { describe, expect, it } from 'vitest'

import { detectPatterns } from '../../src/engine/patternDetector.js'

describe('detectPatterns (Phase 0 stub)', () => {
  it('returns no patterns for empty history', () => {
    expect(detectPatterns([])).toEqual({ patterns: [] })
  })

  it('is pure: same input, same output, no mutation', () => {
    const snapshots: unknown[] = [{ sprintId: '1' }]
    const first = detectPatterns(snapshots)
    const second = detectPatterns(snapshots)
    expect(first).toEqual(second)
    expect(snapshots).toEqual([{ sprintId: '1' }])
  })
})
