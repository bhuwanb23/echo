import { describe, expect, it } from 'vitest'

import { detectPatterns } from '../../src/engine/patternDetector.js'
import type { SprintSnapshot } from '../../src/types/index.js'

import { validSnapshot } from '../types/fixtures.js'

describe('detectPatterns (Phase 1 typed stub)', () => {
  it('returns no patterns for empty history', () => {
    expect(detectPatterns([])).toEqual({ patterns: [] })
  })

  it('is pure: same input, same output, no mutation', () => {
    const snapshots: SprintSnapshot[] = [validSnapshot()]
    const before = structuredClone(snapshots)
    const first = detectPatterns(snapshots)
    const second = detectPatterns(snapshots)
    expect(first).toEqual(second)
    expect(snapshots).toEqual(before)
  })
})
