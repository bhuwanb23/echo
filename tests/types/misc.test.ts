import { describe, expect, it } from 'vitest'

import {
  HealthScoreSchema,
  IssueIndexValueSchema,
  ResolverIndexSchema,
  ResolverRecordSchema,
  RetroActionSchema,
} from '../../src/types/index.js'

import { ISO } from './fixtures.js'

describe('ResolverRecord / ResolverIndex', () => {
  it('parses a resolver record and an accountId-keyed index', () => {
    const record = ResolverRecordSchema.parse({
      accountId: 'acc-dana',
      displayName: 'Dana Kim',
      teamId: 'auth',
      teamName: 'Auth Squad',
      managerId: 'acc-priya',
      managerName: 'Priya Sharma',
      resolvedIssueKeys: ['AUTH-204'],
      avgResolutionDays: 2.6,
      topLabels: ['backend'],
      topComponents: ['auth'],
      lastResolvedAt: ISO,
    })
    expect(record.displayName).toBe('Dana Kim')
    expect(ResolverIndexSchema.parse({ 'acc-dana': record })['acc-dana']).toEqual(record)
    expect(() => ResolverRecordSchema.parse({ ...record, avgResolutionDays: -1 })).toThrow()
  })
})

describe('RetroAction', () => {
  it('parses with nullable resolvedAt/linkedPageId/owner', () => {
    const parsed = RetroActionSchema.parse({
      sprintId: '44',
      patternId: 'recurring-external-blocker',
      actionText: 'Pre-align with Auth before sprint start.',
      createdAt: ISO,
      resolvedAt: null,
      linkedPageId: null,
      ownerAccountId: null,
    })
    expect(parsed.resolvedAt).toBeNull()
  })

  it('accepts patternId: null for ADF-parsed, not-yet-linked actions (§2.3)', () => {
    const parsed = RetroActionSchema.parse({
      sprintId: '45',
      patternId: null,
      actionText: 'Add intake protocol',
      createdAt: ISO,
      resolvedAt: null,
      linkedPageId: 'page-9',
      ownerAccountId: null,
    })
    expect(parsed.patternId).toBeNull()
  })
})

describe('HealthScore', () => {
  it('enforces 0–100 and breakdown shape', () => {
    const ok = HealthScoreSchema.parse({
      teamId: 'horizon',
      score: 42,
      breakdown: [
        { patternId: 'velocity-decay', severity: 'high', trend: 'worsening', deduction: 15 },
      ],
      computedAt: ISO,
    })
    expect(ok.score).toBe(42)
    expect(() =>
      HealthScoreSchema.parse({ teamId: 'horizon', score: 101, breakdown: [], computedAt: ISO }),
    ).toThrow()
  })
})

describe('IssueIndexValue (merged)', () => {
  it('parses patternIds + teamId + entries', () => {
    const parsed = IssueIndexValueSchema.parse({
      patternIds: ['carry-over-cascade'],
      teamId: 'horizon',
      entries: [
        {
          patternId: 'carry-over-cascade',
          role: 'carryOver',
          sprintId: '45',
          summary: 'Carried over 4 sprints',
        },
      ],
    })
    expect(parsed.entries[0]?.role).toBe('carryOver')
    expect(() =>
      IssueIndexValueSchema.parse({ patternIds: ['nope'], teamId: 'horizon', entries: [] }),
    ).toThrow()
  })
})
