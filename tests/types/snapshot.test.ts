import { describe, expect, it } from 'vitest'

import { SprintSnapshotSchema } from '../../src/types/index.js'

import { validSnapshot } from './fixtures.js'

describe('SprintSnapshotSchema', () => {
  it('parses a valid merged snapshot', () => {
    const parsed = SprintSnapshotSchema.parse(validSnapshot())
    expect(parsed.sprintId).toBe('45')
    expect(parsed.issues[0]?.key).toBe('PROJ-1')
    expect(parsed.externalBlockers[0]?.blockerTeamName).toBe('Auth Squad')
    expect(parsed.completionTiming.lateCount).toBe(6)
  })

  it('rejects completionRate outside 0–1', () => {
    expect(() => SprintSnapshotSchema.parse(validSnapshot({ completionRate: 1.5 }))).toThrow()
    expect(() => SprintSnapshotSchema.parse(validSnapshot({ completionRate: -0.1 }))).toThrow()
  })

  it('rejects negative velocity and counts', () => {
    expect(() => SprintSnapshotSchema.parse(validSnapshot({ velocity: -1 }))).toThrow()
    expect(() =>
      SprintSnapshotSchema.parse(validSnapshot({ distinctExternalBlockerTeamCount: -1 })),
    ).toThrow()
  })

  it('rejects non-ISO dates', () => {
    expect(() => SprintSnapshotSchema.parse(validSnapshot({ startDate: 'Dec 1 2026' }))).toThrow()
  })

  it('defaults issue labels/components to [] when absent (Phase 3 fields)', () => {
    const raw = validSnapshot()
    const issue = raw.issues[0] as Record<string, unknown>
    delete issue['labels']
    delete issue['components']
    const parsed = SprintSnapshotSchema.parse(raw)
    expect(parsed.issues[0]?.labels).toEqual([])
    expect(parsed.issues[0]?.components).toEqual([])
  })

  it('accepts an active sprint (completedAt null)', () => {
    expect(SprintSnapshotSchema.parse(validSnapshot({ completedAt: null })).completedAt).toBeNull()
  })
})
