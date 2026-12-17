import type {
  DetectedPattern,
  IssueDetail,
  SprintSnapshot,
} from '../../src/types/index.js'

export const ISO = '2026-12-15T09:00:00.000Z'

export function validSnapshot(overrides: Partial<SprintSnapshot> = {}): SprintSnapshot {
  return {
    sprintId: '45',
    sprintName: 'Sprint 45',
    teamId: 'horizon',
    teamName: 'Horizon Squad',
    boardId: 7,
    startDate: '2026-12-01T09:00:00.000Z',
    endDate: '2026-12-15T09:00:00.000Z',
    completedAt: ISO,
    plannedIssueKeys: ['PROJ-1', 'PROJ-2'],
    completedIssueKeys: ['PROJ-1'],
    carriedOverIssueKeys: ['PROJ-2'],
    injectedIssueKeys: ['PROJ-3'],
    issues: [
      {
        key: 'PROJ-1',
        summary: 'Example issue',
        assigneeAccountId: 'acc-1',
        resolverAccountId: 'acc-1',
        statusHistory: [{ status: 'Done', timestamp: ISO }],
        linkedIssues: [],
        commentCount: 2,
        addedAt: '2026-12-01T09:00:00.000Z',
        completedAt: ISO,
        carriedFromSprintId: null,
        externalBlockerTeamId: null,
        externalBlockerAccountId: null,
        labels: ['backend'],
        components: ['API'],
      },
    ],
    velocity: 21,
    completionRate: 0.64,
    externalBlockers: [
      {
        issueKey: 'PROJ-2',
        blockerAccountId: 'acc-dana',
        blockerTeamId: 'auth',
        blockerTeamName: 'Auth Squad',
        detectedAt: '2026-12-03T09:00:00.000Z',
      },
    ],
    injectors: [
      {
        issueKey: 'PROJ-3',
        injectorAccountId: 'acc-pm',
        injectorTeamId: 'product',
        injectorTeamName: 'Product',
        addedAt: '2026-12-04T09:00:00.000Z',
      },
    ],
    completionTiming: { earlyCount: 4, middleCount: 2, lateCount: 6, latePercentage: 0.5 },
    distinctExternalBlockerTeamCount: 1,
    ...overrides,
  }
}

const DAY_MS = 24 * 60 * 60 * 1000
const SERIES_START_MS = Date.UTC(2026, 0, 5, 9, 0, 0)

/** Deterministic sprint i dates: 14-day sprints from 2026-01-05. */
export function seriesDates(index: number): {
  sprintId: string
  sprintName: string
  startDate: string
  endDate: string
} {
  const startMs = SERIES_START_MS + index * 14 * DAY_MS
  return {
    sprintId: String(40 + index),
    sprintName: `Sprint ${40 + index}`,
    startDate: new Date(startMs).toISOString(),
    endDate: new Date(startMs + 14 * DAY_MS).toISOString(),
  }
}

export function issueDetail(overrides: Partial<IssueDetail> = {}): IssueDetail {
  return {
    key: 'PROJ-1',
    summary: 'Example issue',
    assigneeAccountId: 'acc-1',
    resolverAccountId: null,
    statusHistory: [],
    linkedIssues: [],
    commentCount: 0,
    addedAt: '2026-01-05T09:00:00.000Z',
    completedAt: null,
    carriedFromSprintId: null,
    externalBlockerTeamId: null,
    externalBlockerAccountId: null,
    labels: [],
    components: [],
    ...overrides,
  }
}

/**
 * Chronological snapshot series for engine tests. `build(i)` overrides the
 * i-th sprint (sprintId = String(40 + i), 14-day spacing from 2026-01-05).
 */
export function sprintSeries(
  count: number,
  build: (index: number) => Partial<SprintSnapshot> = () => ({}),
): SprintSnapshot[] {
  return Array.from({ length: count }, (_, i) => {
    const dates = seriesDates(i)
    return {
      ...validSnapshot(),
      sprintId: dates.sprintId,
      sprintName: dates.sprintName,
      startDate: dates.startDate,
      endDate: dates.endDate,
      completedAt: dates.endDate,
      plannedIssueKeys: [],
      completedIssueKeys: [],
      carriedOverIssueKeys: [],
      injectedIssueKeys: [],
      issues: [],
      velocity: 0,
      completionRate: 0,
      externalBlockers: [],
      injectors: [],
      completionTiming: { earlyCount: 0, middleCount: 0, lateCount: 0, latePercentage: 0 },
      distinctExternalBlockerTeamCount: 0,
      ...build(i),
    }
  })
}

export function validPattern(overrides: Partial<DetectedPattern> = {}): DetectedPattern {
  return {
    patternId: 'recurring-external-blocker',
    severity: 'critical',
    trend: 'worsening',
    title: 'Recurring External Blocker — Auth Squad',
    description: 'Auth Squad blocked Horizon Squad in 5 of 8 sprints.',
    evidence: [
      { sprintId: '45', sprintName: 'Sprint 45', detail: 'AUTH blocked PROJ-2', metric: 84 },
      { sprintId: '44', sprintName: 'Sprint 44', detail: 'AUTH blocked PROJ-9', metric: null },
    ],
    affectedSprints: ['44', '45'],
    affectedActors: ['auth', 'acc-dana'],
    suggestedAction: 'Escalate to Auth Squad lead.',
    detectedAt: ISO,
    active: true,
    sprintCount: 5,
    windowCount: 8,
    trendDetail: { firstHalfCount: 2, secondHalfCount: 3 },
    actionPath: {
      people: [{ accountId: 'acc-dana', name: 'Dana', role: 'resolver', teamName: 'Auth Squad' }],
      issues: [{ key: 'PROJ-2', summary: 'Blocked work' }],
      suggestion: 'Talk to Dana directly.',
    },
    ...overrides,
  }
}
