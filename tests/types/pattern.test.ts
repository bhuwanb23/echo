import { describe, expect, it } from 'vitest'

import type { DetectedPattern } from '../../src/types/index.js'
import {
  DetectedPatternSchema,
  PatternEvidenceSchema,
  PatternTypeSchema,
} from '../../src/types/index.js'

import { validPattern } from './fixtures.js'

describe('DetectedPatternSchema (Phase 1 canonical + merged fields)', () => {
  it('parses a valid pattern including retained trendDetail/actionPath', () => {
    const parsed = DetectedPatternSchema.parse(validPattern())
    expect(parsed.patternId).toBe('recurring-external-blocker')
    expect(parsed.trendDetail.secondHalfCount).toBe(3)
    expect(parsed.actionPath.people[0]?.name).toBe('Dana')
    expect(parsed.evidence[1]?.metric).toBeNull()
  })

  it('rejects unknown patternId and severity', () => {
    expect(() => PatternTypeSchema.parse('not-a-pattern')).toThrow()
    expect(() =>
      DetectedPatternSchema.parse(
        validPattern({ severity: 'urgent' as DetectedPattern['severity'] }),
      ),
    ).toThrow()
  })

  it('PatternEvidence accepts numeric and null metrics, rejects missing fields', () => {
    expect(
      PatternEvidenceSchema.parse({ sprintId: '1', sprintName: 'S1', detail: 'x', metric: 3 }),
    ).toBeTruthy()
    expect(() =>
      PatternEvidenceSchema.parse({ sprintId: '1', sprintName: 'S1', metric: 3 }),
    ).toThrow()
  })
})
