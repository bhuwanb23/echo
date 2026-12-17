import { describe, expect, it } from 'vitest'

import {
  PATTERN_META,
  abbreviateSprintName,
  healthBand,
  patternTrendArrow,
  retroStatus,
  severityStyle,
} from '../../static/src/lib/patternMeta.js'
import { parseContext, routeFor } from '../../static/src/lib/context.js'
import { PatternTypeSchema } from '../../src/types/index.js'
import type { RetroAction } from '../../src/types/index.js'

describe('patternMeta', () => {
  it('covers all 8 pattern types with emoji + name', () => {
    const ids = PatternTypeSchema.options
    expect(ids).toHaveLength(8)
    for (const id of ids) {
      expect(PATTERN_META[id].emoji).not.toBe('')
      expect(PATTERN_META[id].name).not.toBe('')
    }
    expect(PATTERN_META['recurring-external-blocker']).toEqual({
      emoji: '🔁',
      name: 'Recurring Blocker',
    })
    expect(PATTERN_META['dependency-concentration'].name).toBe('Dependency Concentration')
  })

  it('severity styles are distinct per level', () => {
    expect(severityStyle('critical').color).not.toBe(severityStyle('high').color)
    expect(severityStyle('high').color).not.toBe(severityStyle('medium').color)
  })

  it('healthBand boundaries: ≥70 good, 40–69 warn, <40 bad', () => {
    expect(healthBand(100).band).toBe('good')
    expect(healthBand(70).band).toBe('good')
    expect(healthBand(69).band).toBe('warn')
    expect(healthBand(40).band).toBe('warn')
    expect(healthBand(39).band).toBe('bad')
    expect(healthBand(0).band).toBe('bad')
  })

  it('trend arrows map worsening down, improving/new up, stable flat', () => {
    expect(patternTrendArrow('worsening')).toBe('↓')
    expect(patternTrendArrow('improving')).toBe('↑')
    expect(patternTrendArrow('new')).toBe('↑')
    expect(patternTrendArrow('stable')).toBe('→')
  })

  it('abbreviateSprintName keeps last two tokens', () => {
    expect(abbreviateSprintName('Horizon Sprint 45')).toBe('Sprint 45')
    expect(abbreviateSprintName('Sprint 45')).toBe('Sprint 45')
    expect(abbreviateSprintName('  One  ')).toBe('One')
  })
})

describe('retroStatus', () => {
  const base: RetroAction = {
    sprintId: '45',
    patternId: 'carry-over-cascade',
    actionText: 'Split large items',
    createdAt: '2026-12-15T09:00:00.000Z',
    resolvedAt: null,
    linkedPageId: null,
    ownerAccountId: null,
  }

  it('resolved → Followed Through', () => {
    expect(
      retroStatus({ ...base, resolvedAt: '2026-12-16T09:00:00.000Z' }, new Set()),
    ).toBe('Followed Through')
  })

  it('unresolved + pattern still active → Violated', () => {
    expect(retroStatus(base, new Set(['carry-over-cascade']))).toBe('Violated')
  })

  it('unresolved + pattern inactive or unlinked → Pending', () => {
    expect(retroStatus(base, new Set())).toBe('Pending')
    expect(retroStatus({ ...base, patternId: null }, new Set(['carry-over-cascade']))).toBe(
      'Pending',
    )
  })
})

describe('parseContext + routeFor', () => {
  it('parses nested extension shape (bridge getContext)', () => {
    const parsed = parseContext({
      moduleKey: 'echo-issue-panel',
      extension: {
        type: 'jira:issuePanel',
        issue: { id: '10001', key: 'HOR-42' },
        project: { id: '7', key: 'HOR' },
        location: 'https://example.atlassian.net/browse/HOR-42',
      },
    })
    expect(parsed.issueKey).toBe('HOR-42')
    expect(parsed.projectKey).toBe('HOR')
    expect(parsed.location).toContain('/browse/HOR-42')
    expect(routeFor(parsed)).toBe('issue')
  })

  it('routes admin and project by module key', () => {
    expect(routeFor(parseContext({ moduleKey: 'echo-admin-page' }))).toBe('admin')
    expect(routeFor(parseContext({ moduleKey: 'echo-project-page', extension: { project: { key: 'PLT' } } }))).toBe(
      'project',
    )
  })

  it('falls back to keys when module key is absent', () => {
    expect(routeFor(parseContext({ extension: { issue: { key: 'HOR-1' } } }))).toBe('issue')
    expect(routeFor(parseContext({ extension: { project: { key: 'HOR' } } }))).toBe('project')
    expect(routeFor(parseContext(null))).toBe('unknown')
    expect(routeFor(parseContext({}))).toBe('unknown')
  })

  it('parses flat shape too', () => {
    const parsed = parseContext({ issueKey: 'HOR-9', projectKey: 'HOR' })
    expect(parsed.issueKey).toBe('HOR-9')
    expect(routeFor(parsed)).toBe('issue')
  })
})
