import { describe, expect, it } from 'vitest'

import { detectPatterns } from '../../src/engine/patternDetector.js'
import { createDefaultTeamConfig } from '../../src/types/index.js'
import type {
  BlockerRecord,
  InjectorRecord,
  PatternType,
  RetroAction,
  SprintSnapshot,
  TeamConfig,
} from '../../src/types/index.js'

import { ISO, issueDetail, seriesDates, sprintSeries } from '../types/fixtures.js'

const BASE = createDefaultTeamConfig('horizon', 7)
const withThresholds = (partial: Partial<TeamConfig['thresholds']>): TeamConfig => ({
  ...BASE,
  thresholds: { ...BASE.thresholds, ...partial },
})

const blocker = (
  issueKey: string,
  teamId = 'auth',
  teamName = 'Auth Squad',
  accountId = 'acc-dana',
): BlockerRecord => ({
  issueKey,
  blockerAccountId: accountId,
  blockerTeamId: teamId,
  blockerTeamName: teamName,
  detectedAt: ISO,
})

const injector = (
  issueKey: string,
  accountId = 'acc-pm',
  teamId = 'product',
  teamName = 'Product Team',
): InjectorRecord => ({
  issueKey,
  injectorAccountId: accountId,
  injectorTeamId: teamId,
  injectorTeamName: teamName,
  addedAt: ISO,
})

const retro = (overrides: Partial<RetroAction> = {}): RetroAction => ({
  sprintId: '40',
  patternId: 'recurring-external-blocker',
  actionText: 'Pre-align with Auth',
  createdAt: ISO,
  resolvedAt: null,
  linkedPageId: null,
  ownerAccountId: 'acc-9',
  ...overrides,
})

const byPatternAndActor = (
  patterns: ReturnType<typeof detectPatterns>,
  patternId: PatternType,
  actor?: string,
) =>
  patterns.filter(
    (p) =>
      p.patternId === patternId &&
      (actor === undefined || p.affectedActors.includes(actor)),
  )

const blockersIn = (idxs: number[], perSprint = 1): ((i: number) => Partial<SprintSnapshot>) =>
  (i) => ({
    externalBlockers: idxs.includes(i)
      ? Array.from({ length: perSprint }, (_, k) => blocker(`PROJ-${k + 1}`))
      : [],
  })

describe('detectPatterns (§3.2) plumbing', () => {
  it('returns [] for empty history', () => {
    expect(detectPatterns([], BASE)).toEqual([])
  })

  it('is pure: sorts a copy, never mutates input, honours injected detectedAt', () => {
    const snapshots = sprintSeries(4, blockersIn([0, 1, 2]))
    const reversed = [...snapshots].reverse()
    const before = structuredClone(reversed)
    const forward = detectPatterns(snapshots, BASE, [], ISO)
    const fromReversed = detectPatterns(reversed, BASE, [], ISO)
    expect(fromReversed).toEqual(forward)
    expect(reversed).toEqual(before)
    expect(forward.length).toBeGreaterThan(0)
    expect(forward.every((p) => p.detectedAt === ISO)).toBe(true)
    expect(forward.every((p) => p.windowCount === 4 && p.active)).toBe(true)
  })
})

describe('Phase 8 audit gaps (§8.1)', () => {
  it('empty blocker/injector fields fire nothing at all', () => {
    // sprintSeries defaults: externalBlockers/injectors/issues all empty.
    expect(detectPatterns(sprintSeries(8), BASE, [], ISO)).toEqual([])
  })

  it('P1 at 8/8 sprints is critical with sprintCount 8', () => {
    const snapshots = sprintSeries(8, blockersIn([0, 1, 2, 3, 4, 5, 6, 7]))
    const pattern = byPatternAndActor(
      detectPatterns(snapshots, BASE, [], ISO),
      'recurring-external-blocker',
    )[0]
    expect(pattern?.severity).toBe('critical')
    expect(pattern?.sprintCount).toBe(8)
  })

  it('P1 trend is new when the prior window has zero blocker sprints', () => {
    // Series [0,0,0,0,0,1,1,1]: meets minSprints (3) with an all-zero prior window.
    const snapshots = sprintSeries(8, blockersIn([5, 6, 7]))
    const pattern = byPatternAndActor(
      detectPatterns(snapshots, BASE, [], ISO),
      'recurring-external-blocker',
    )[0]
    expect(pattern?.trend).toBe('new')
    expect(pattern?.sprintCount).toBe(3)
  })

  it('P2 at 8/8 sprints fires team + individual, both critical', () => {
    const snapshots = sprintSeries(8, (i) => ({ injectors: [injector(`PROJ-${i + 1}`)] }))
    const chronic = byPatternAndActor(detectPatterns(snapshots, BASE, [], ISO), 'chronic-scope-injection')
    const team = chronic.find((p) => p.affectedActors[0] === 'product')
    const person = chronic.find((p) => p.affectedActors[0] === 'acc-pm')
    expect(team?.severity).toBe('critical')
    expect(team?.sprintCount).toBe(8)
    expect(person?.severity).toBe('critical')
    expect(person?.sprintCount).toBe(8)
  })

  it('P2 one below minSprintsForPattern does not fire (team or individual)', () => {
    const snapshots = sprintSeries(8, (i) =>
      i < BASE.thresholds.minSprintsForPattern - 1 ? { injectors: [injector('PROJ-3')] } : {},
    )
    expect(
      byPatternAndActor(detectPatterns(snapshots, BASE, [], ISO), 'chronic-scope-injection'),
    ).toEqual([])
  })

  it('P5 at 8/8 sprints is critical; trend new when prior window is zero', () => {
    const make = (idxs: number[]) =>
      sprintSeries(8, (i) =>
        idxs.includes(i)
          ? {
              issues: [
                issueDetail({
                  resolverAccountId: 'acc-1',
                  externalBlockerTeamId: 'auth',
                  completedAt: seriesDates(i).endDate,
                }),
              ],
              completedIssueKeys: ['PROJ-1'],
            }
          : {},
      )
    const all8 = byPatternAndActor(detectPatterns(make([0, 1, 2, 3, 4, 5, 6, 7]), BASE, [], ISO), 'bottleneck-person')[0]
    expect(all8?.severity).toBe('critical')
    expect(all8?.sprintCount).toBe(8)

    const lateOnly = byPatternAndActor(detectPatterns(make([5, 6, 7]), BASE, [], ISO), 'bottleneck-person')[0]
    expect(lateOnly?.trend).toBe('new')
    expect(lateOnly?.sprintCount).toBe(3)
  })
})

describe('P1 — recurring external blocker', () => {
  it('fires critical at 6/8 sprints, one per team, unknown teams ignored', () => {
    const snapshots = sprintSeries(8, (i) => ({
      externalBlockers: [
        ...(i < 6 ? [blocker('PROJ-1'), blocker('PROJ-404')] : []),
        blocker('PROJ-9', 'unknown', 'Unknown Team'),
      ],
    }))
    const patterns = byPatternAndActor(detectPatterns(snapshots, BASE, [], ISO), 'recurring-external-blocker')
    expect(patterns).toHaveLength(1)
    const pattern = patterns[0] as (typeof patterns)[number]
    expect(pattern.severity).toBe('critical')
    expect(pattern.sprintCount).toBe(6)
    expect(pattern.affectedActors).toEqual(['auth'])
    expect(pattern.affectedSprints).toHaveLength(6)
    expect(pattern.evidence[0]?.metric).toBe(2)
    // PROJ-404 is not in any snapshot.issues → summary ''
    expect(pattern.actionPath.issues).toContainEqual({ key: 'PROJ-404', summary: '' })
    expect(pattern.trendDetail.firstHalfCount + pattern.trendDetail.secondHalfCount).toBe(6)
  })

  it('severity tiers: 4/8 high with worsening trend, 3/8 medium, 2/8 no fire', () => {
    const counts = [1, 0, 1, 0, 2, 2, 0, 0]
    const high = detectPatterns(
      sprintSeries(8, (i) => ({
        externalBlockers: Array.from({ length: counts[i] as number }, (_, k) =>
          blocker(`PROJ-${k + 1}`),
        ),
      })),
      BASE,
      [],
      ISO,
    )
    const highPattern = byPatternAndActor(high, 'recurring-external-blocker')[0]
    expect(highPattern?.severity).toBe('high')
    expect(highPattern?.trend).toBe('worsening')

    const medium = byPatternAndActor(
      detectPatterns(sprintSeries(8, blockersIn([5, 6, 7])), BASE, [], ISO),
      'recurring-external-blocker',
    )[0]
    expect(medium?.severity).toBe('medium')
    expect(medium?.trend).toBe('new')

    const none = byPatternAndActor(
      detectPatterns(sprintSeries(8, blockersIn([0, 1])), BASE, [], ISO),
      'recurring-external-blocker',
    )
    expect(none).toEqual([])
  })
})

describe('P2 — chronic scope injection', () => {
  it('fires per-team and per-individual; unknown teams skipped at team level only', () => {
    const snapshots = sprintSeries(8, (i) => ({
      injectors: [
        ...(i < 4 ? [injector('PROJ-3')] : []),
        ...(i >= 4 && i < 7 ? [injector('PROJ-4', 'acc-y', 'growth', 'Growth')] : []),
        ...(i < 5 ? [injector('PROJ-404', 'acc-z', 'unknown', 'Unknown Team')] : []),
      ],
    }))
    const all = detectPatterns(snapshots, BASE, [], ISO)
    const chronic = byPatternAndActor(all, 'chronic-scope-injection')
    const actors = chronic.map((p) => p.affectedActors[0])
    expect(actors).toContain('product')
    expect(actors).toContain('acc-pm')
    expect(actors).toContain('growth')
    expect(actors).toContain('acc-y')
    expect(actors).toContain('acc-z')
    expect(actors).not.toContain('unknown')
    const person = chronic.find((p) => p.affectedActors[0] === 'acc-pm')
    expect(person?.title).toContain('acc-pm')
    expect(person?.sprintCount).toBe(4)
  })

  it('uses configured minSprintsForPattern overrides', () => {
    const snapshots = sprintSeries(4, (i) =>
      i < 2 ? { injectors: [injector('PROJ-3')] } : {},
    )
    const patterns = detectPatterns(snapshots, withThresholds({ minSprintsForPattern: 2 }), [], ISO)
    expect(byPatternAndActor(patterns, 'chronic-scope-injection', 'product')).toHaveLength(1)
  })
})

describe('P3 — retro action not followed through', () => {
  it('fires critical when the linked pattern fires in a subsequent sprint', () => {
    const snapshots = sprintSeries(4, blockersIn([1]))
    const patterns = detectPatterns(
      snapshots,
      BASE,
      [retro({ ownerAccountId: 'acc-9' })],
      ISO,
    )
    const retroPatterns = byPatternAndActor(patterns, 'retro-not-followed')
    expect(retroPatterns).toHaveLength(1)
    expect(retroPatterns[0]?.severity).toBe('critical')
    expect(retroPatterns[0]?.trend).toBe('worsening')
    expect(retroPatterns[0]?.affectedActors).toEqual(['acc-9'])
    expect(retroPatterns[0]?.affectedSprints).toEqual(['41'])
    expect(retroPatterns[0]?.evidence).toHaveLength(2)
  })

  it('does not fire when the linked pattern stays away; skips null-pattern and out-of-window actions', () => {
    const snapshots = sprintSeries(4, blockersIn([0]))
    const patterns = detectPatterns(
      snapshots,
      BASE,
      [
        retro(),
        retro({ patternId: null, actionText: 'unlinked' }),
        retro({ sprintId: '999', actionText: 'ghost' }),
      ],
      ISO,
    )
    expect(byPatternAndActor(patterns, 'retro-not-followed')).toEqual([])
  })

  it('ownerless violating action fires with no affected actors', () => {
    const snapshots = sprintSeries(3, (i) => ({
      injectors: i === 1 ? [injector('PROJ-3')] : [],
    }))
    const patterns = detectPatterns(
      snapshots,
      BASE,
      [retro({ patternId: 'chronic-scope-injection', ownerAccountId: null })],
      ISO,
    )
    const retroPatterns = byPatternAndActor(patterns, 'retro-not-followed')
    expect(retroPatterns).toHaveLength(1)
    expect(retroPatterns[0]?.affectedActors).toEqual([])
    expect(retroPatterns[0]?.actionPath.people).toEqual([])
  })

  it('detects violations for velocity-decay, bottleneck, carry-over, late and dependency patterns', () => {
    const cases: Array<{ patternId: PatternType; snapshots: SprintSnapshot[] }> = [
      {
        patternId: 'velocity-decay',
        snapshots: sprintSeries(3, (i) => ({ completionRate: [0.9, 0.8, 0.7][i] as number })),
      },
      {
        patternId: 'bottleneck-person',
        snapshots: sprintSeries(3, (i) =>
          i === 1
            ? {
                issues: [
                  issueDetail({
                    resolverAccountId: 'acc-1',
                    externalBlockerTeamId: 'auth',
                    completedAt: seriesDates(1).endDate,
                  }),
                ],
                completedIssueKeys: ['PROJ-1'],
              }
            : {},
        ),
      },
      {
        patternId: 'carry-over-cascade',
        snapshots: sprintSeries(3, (i) =>
          i === 1
            ? { carriedOverIssueKeys: ['PROJ-9'] }
            : i === 2
              ? { plannedIssueKeys: ['PROJ-9'] }
              : {},
        ),
      },
      {
        patternId: 'dependency-concentration',
        snapshots: sprintSeries(3, (i) =>
          i === 1
            ? {
                externalBlockers: [
                  blocker('PROJ-1', 'auth'),
                  blocker('PROJ-2', 'billing', 'Billing', 'acc-b1'),
                  blocker('PROJ-3', 'growth', 'Growth', 'acc-g1'),
                ],
              }
            : {},
        ),
      },
      {
        patternId: 'late-completion-clustering',
        snapshots: sprintSeries(3, (i) =>
          i === 1
            ? {
                issues: [
                  issueDetail({
                    completedAt: seriesDates(1).endDate,
                    statusHistory: [
                      { status: 'Done', timestamp: seriesDates(1).endDate },
                    ],
                  }),
                ],
                completedIssueKeys: ['PROJ-1'],
              }
            : {},
        ),
      },
    ]
    for (const { patternId, snapshots } of cases) {
      const patterns = detectPatterns(snapshots, BASE, [retro({ patternId })], ISO)
      expect(
        byPatternAndActor(patterns, 'retro-not-followed').length,
        `expected retro violation for ${patternId}`,
      ).toBe(1)
    }
  })
})

describe('P4 — velocity decay', () => {
  it('critical + worsening when the last-3 decline steepens', () => {
    const rates = [0.9, 0.88, 0.86, 0.84, 0.82, 0.7, 0.55, 0.4]
    const snapshots = sprintSeries(8, (i) => ({ completionRate: rates[i] as number }))
    const pattern = byPatternAndActor(detectPatterns(snapshots, BASE, [], ISO), 'velocity-decay')[0]
    expect(pattern?.severity).toBe('critical')
    expect(pattern?.trend).toBe('worsening')
    expect(pattern?.sprintCount).toBe(3)
    expect(pattern?.evidence.map((e) => e.metric)).toEqual([70, 55, 40])
  })

  it('medium + improving when the decline flattens', () => {
    const rates = [0.9, 0.7, 0.5, 0.45, 0.44, 0.43, 0.42, 0.41]
    const snapshots = sprintSeries(8, (i) => ({ completionRate: rates[i] as number }))
    const pattern = byPatternAndActor(detectPatterns(snapshots, BASE, [], ISO), 'velocity-decay')[0]
    expect(pattern?.severity).toBe('medium')
    expect(pattern?.trend).toBe('improving')
  })

  it('high tier and worsening fallback with fewer than 6 snapshots', () => {
    const rates = [0.9, 0.75, 0.65, 0.6]
    const snapshots = sprintSeries(4, (i) => ({ completionRate: rates[i] as number }))
    const pattern = byPatternAndActor(detectPatterns(snapshots, BASE, [], ISO), 'velocity-decay')[0]
    expect(pattern?.severity).toBe('high')
    expect(pattern?.trend).toBe('worsening')
  })

  it('does not fire when the last 3 are not strictly declining, or with <3 snapshots', () => {
    const rates = [0.9, 0.5, 0.6, 0.55]
    const snapshots = sprintSeries(4, (i) => ({ completionRate: rates[i] as number }))
    expect(byPatternAndActor(detectPatterns(snapshots, BASE, [], ISO), 'velocity-decay')).toEqual([])

    const two = sprintSeries(2, (i) => ({ completionRate: [0.9, 0.8][i] as number }))
    expect(byPatternAndActor(detectPatterns(two, BASE, [], ISO), 'velocity-decay')).toEqual([])
  })
})

describe('P5 — bottleneck person', () => {
  it('fires for the resolver of externally-blocked work across sprints (both detection paths)', () => {
    const snapshots = sprintSeries(4, (i) => {
      const end = seriesDates(i).endDate
      const viaField = issueDetail({
        key: 'PROJ-1',
        resolverAccountId: 'acc-1',
        externalBlockerTeamId: 'auth',
        completedAt: end,
      })
      const viaRecords =
        i === 3
          ? issueDetail({
              key: 'PROJ-2',
              resolverAccountId: 'acc-1',
              externalBlockerTeamId: null,
              completedAt: end,
            })
          : undefined
      const distractors = [
        issueDetail({ key: 'PROJ-3', resolverAccountId: null, externalBlockerTeamId: 'auth', completedAt: end }),
        issueDetail({ key: 'PROJ-4', resolverAccountId: 'acc-2', externalBlockerTeamId: null, completedAt: end }),
        issueDetail({ key: 'PROJ-5', resolverAccountId: 'acc-1', externalBlockerTeamId: 'auth', completedAt: null }),
        issueDetail({ key: 'PROJ-8', resolverAccountId: 'acc-1', completedAt: null, statusHistory: [] }),
      ]
      return {
        issues: [viaField, ...(viaRecords ? [viaRecords] : []), ...distractors],
        completedIssueKeys: ['PROJ-1', ...(viaRecords ? ['PROJ-2'] : []), 'PROJ-3', 'PROJ-4'],
        externalBlockers: viaRecords ? [blocker('PROJ-2')] : [],
      }
    })
    const patterns = detectPatterns(snapshots, BASE, [], ISO)
    const bottleneck = byPatternAndActor(patterns, 'bottleneck-person')
    expect(bottleneck).toHaveLength(1)
    expect(bottleneck[0]?.affectedActors).toEqual(['acc-1'])
    expect(bottleneck[0]?.severity).toBe('critical')
    expect(bottleneck[0]?.sprintCount).toBe(4)
  })

  it('fires with zero-count sprints inside the window (trendDetail halves)', () => {
    const snapshots = sprintSeries(5, (i) =>
      i % 2 === 0
        ? {
            issues: [
              issueDetail({
                resolverAccountId: 'acc-1',
                externalBlockerTeamId: 'auth',
                completedAt: seriesDates(i).endDate,
              }),
            ],
            completedIssueKeys: ['PROJ-1'],
          }
        : {},
    )
    const pattern = byPatternAndActor(detectPatterns(snapshots, BASE, [], ISO), 'bottleneck-person')[0]
    expect(pattern?.sprintCount).toBe(3)
    expect(pattern?.trendDetail).toEqual({ firstHalfCount: 1, secondHalfCount: 2 })
  })

  it('does not fire below the sprint threshold', () => {
    const snapshots = sprintSeries(4, (i) =>
      i < 2
        ? {
            issues: [
              issueDetail({
                resolverAccountId: 'acc-1',
                externalBlockerTeamId: 'auth',
                completedAt: seriesDates(i).endDate,
              }),
            ],
            completedIssueKeys: ['PROJ-1'],
          }
        : {},
    )
    expect(byPatternAndActor(detectPatterns(snapshots, BASE, [], ISO), 'bottleneck-person')).toEqual([])
  })
})

describe('P6 — carry-over cascade', () => {
  it('fires per issue by streak length (3 medium / 4 high / 6 critical), ignores resets', () => {
    const carried: Record<string, number[]> = {
      'PROJ-9': [1, 2],
      'PROJ-8': [0, 1, 2],
      'PROJ-7': [0, 1, 2, 3, 4],
      'PROJ-6': [0, 3],
      'PROJ-Z': [5, 6, 7],
    }
    const snapshots = sprintSeries(8, (i) => ({
      carriedOverIssueKeys: Object.entries(carried)
        .filter(([, idxs]) => idxs.includes(i))
        .map(([key]) => key),
      plannedIssueKeys: Object.entries(carried)
        .filter(([, idxs]) => idxs.some((s) => s + 1 === i))
        .map(([key]) => key),
    }))
    const cascades = byPatternAndActor(detectPatterns(snapshots, BASE, [], ISO), 'carry-over-cascade')
    const byKey = new Map(
      cascades.map((p) => [p.actionPath.issues[0]?.key, p] as const),
    )
    expect(byKey.get('PROJ-9')?.severity).toBe('medium')
    expect(byKey.get('PROJ-9')?.sprintCount).toBe(3)
    expect(byKey.get('PROJ-8')?.severity).toBe('high')
    expect(byKey.get('PROJ-8')?.sprintCount).toBe(4)
    expect(byKey.get('PROJ-7')?.severity).toBe('critical')
    expect(byKey.get('PROJ-7')?.sprintCount).toBe(6)
    expect(byKey.has('PROJ-6')).toBe(false)
    // PROJ-Z streak ends at the series edge; its summary falls back to ''
    expect(byKey.get('PROJ-Z')?.severity).toBe('medium')
    expect(byKey.get('PROJ-Z')?.actionPath.issues[0]?.summary).toBe('')
  })
})

describe('P7 — late completion clustering', () => {
  function lateSeries(lateCounts: number[], total = 4): SprintSnapshot[] {
    return sprintSeries(lateCounts.length, (i) => {
      const { startDate, endDate } = seriesDates(i)
      const lateTs = new Date(Date.parse(endDate) - 3_600_000).toISOString()
      const earlyTs = new Date(Date.parse(startDate) + 86_400_000).toISOString()
      const issues: ReturnType<typeof issueDetail>[] = []
      const late = lateCounts[i] as number
      for (let k = 0; k < total; k += 1) {
        const isLate = k < late
        const doneTs = isLate ? lateTs : earlyTs
        issues.push(
          issueDetail({
            key: `PROJ-${k + 1}`,
            completedAt: doneTs,
            // First late issue of sprint 2 exercises the completedAt fallback.
            // Non-late issues carry an In Progress → Done history.
            statusHistory:
              k === 0 && i === 2
                ? []
                : [
                    ...(isLate
                      ? []
                      : [
                          {
                            status: 'In Progress',
                            timestamp: new Date(
                              Date.parse(startDate) + 3_600_000,
                            ).toISOString(),
                          },
                        ]),
                    { status: 'Done', timestamp: doneTs },
                  ],
          }),
        )
      }
      return {
        issues,
        completedIssueKeys: issues.map((x) => x.key),
      }
    })
  }

  it('fires critical when most sprints qualify at exactly/above threshold, trend worsening', () => {
    const snapshots = lateSeries([0, 0, 3, 3, 3, 3, 3, 3])
    // Sprint idx0 has no completed issues at all → 0% via the empty guard:
    snapshots[0] = { ...(snapshots[0] as SprintSnapshot), issues: [], completedIssueKeys: [] }
    const pattern = byPatternAndActor(detectPatterns(snapshots, BASE, [], ISO), 'late-completion-clustering')[0]
    expect(pattern?.severity).toBe('critical')
    expect(pattern?.trend).toBe('worsening')
    expect(pattern?.sprintCount).toBe(6)
  })

  it('boundary: exactly 60% late qualifies; below-threshold series does not fire', () => {
    // 3 of 5 completions late = 0.6 exactly → qualifies (>= threshold).
    const proper = lateSeries([3, 3, 3], 5)
    const pattern = byPatternAndActor(
      detectPatterns(proper, BASE, [], ISO),
      'late-completion-clustering',
    )[0]
    expect(pattern?.severity).toBe('critical')

    const below = lateSeries([2, 2, 2, 2], 4)
    expect(
      byPatternAndActor(detectPatterns(below, BASE, [], ISO), 'late-completion-clustering'),
    ).toEqual([])
  })

  it('at 8/8 qualifying sprints is critical with sprintCount 8 (§8.1 maximum)', () => {
    const snapshots = lateSeries([3, 3, 3, 3, 3, 3, 3, 3])
    const pattern = byPatternAndActor(
      detectPatterns(snapshots, BASE, [], ISO),
      'late-completion-clustering',
    )[0]
    expect(pattern?.severity).toBe('critical')
    expect(pattern?.sprintCount).toBe(8)
  })
})

describe('P8 — dependency concentration', () => {
  const teams = (names: string[]): BlockerRecord[] =>
    names.map((teamId, k) => blocker(`PROJ-${k + 1}`, teamId, teamId, `acc-${teamId}`))

  it('medium at 2 qualifying sprints with 3 teams; unknown excluded from distinct count', () => {
    const snapshots = sprintSeries(8, (i) =>
      i < 2
        ? {
            externalBlockers: [
              ...teams(['auth', 'billing', 'growth']),
              blocker('PROJ-9', 'unknown', 'Unknown Team'),
            ],
          }
        : {},
    )
    const pattern = byPatternAndActor(
      detectPatterns(snapshots, BASE, [], ISO),
      'dependency-concentration',
    )[0]
    expect(pattern?.severity).toBe('medium')
    expect(pattern?.sprintCount).toBe(2)
    expect(pattern?.evidence[0]?.detail).toContain('auth: 1')
    expect(pattern?.affectedActors).not.toContain('unknown')
  })

  it('critical via 5 distinct teams, and via 4 qualifying sprints', () => {
    const byTeams = sprintSeries(4, (i) =>
      i === 0
        ? { externalBlockers: teams(['auth', 'billing', 'growth', 'data', 'platform']) }
        : i === 1
          ? { externalBlockers: teams(['auth', 'billing', 'growth']) }
          : {},
    )
    expect(
      byPatternAndActor(detectPatterns(byTeams, BASE, [], ISO), 'dependency-concentration')[0]
        ?.severity,
    ).toBe('critical')

    const byRecurrence = sprintSeries(4, (i) =>
      i < 4 ? { externalBlockers: teams(['auth', 'billing', 'growth']) } : {},
    )
    expect(
      byPatternAndActor(detectPatterns(byRecurrence, BASE, [], ISO), 'dependency-concentration')[0]
        ?.severity,
    ).toBe('critical')
  })

  it('high via 4 distinct teams or 3 qualifying sprints; single qualifying sprint does not fire', () => {
    const byTeams = sprintSeries(4, (i) =>
      i === 0
        ? { externalBlockers: teams(['auth', 'billing', 'growth', 'data']) }
        : i === 1
          ? { externalBlockers: teams(['auth', 'billing', 'growth']) }
          : {},
    )
    expect(
      byPatternAndActor(detectPatterns(byTeams, BASE, [], ISO), 'dependency-concentration')[0]
        ?.severity,
    ).toBe('high')

    const byRecurrence = sprintSeries(4, (i) =>
      i < 3 ? { externalBlockers: teams(['auth', 'billing', 'growth']) } : {},
    )
    expect(
      byPatternAndActor(detectPatterns(byRecurrence, BASE, [], ISO), 'dependency-concentration')[0]
        ?.severity,
    ).toBe('high')

    const single = sprintSeries(4, (i) =>
      i === 0 ? { externalBlockers: teams(['auth', 'billing', 'growth']) } : {},
    )
    expect(
      byPatternAndActor(detectPatterns(single, BASE, [], ISO), 'dependency-concentration'),
    ).toEqual([])
  })
})
