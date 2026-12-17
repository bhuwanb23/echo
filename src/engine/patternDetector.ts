import type {
  ActionPath,
  DetectedPattern,
  PatternEvidence,
  PatternSeverity,
  PatternTrend,
  PatternType,
  RetroAction,
  SprintSnapshot,
  TeamConfig,
} from '../types/index.js'
import { DetectedPatternSchema } from '../types/index.js'

import { computeTrend } from './trendCalculator.js'

/**
 * Pattern detector (§3.2). Pure: snapshots + config (+ retro actions) in,
 * DetectedPattern[] out. No storage, no API, no mutation of inputs.
 * Snapshots are sorted chronologically by startDate defensively.
 */

const DONE_STATUSES: readonly string[] = ['Done', 'Closed', 'Resolved']
const UNKNOWN_TEAM = 'unknown'

interface Draft {
  patternId: PatternType
  severity: PatternSeverity
  trend: PatternTrend
  title: string
  description: string
  evidence: PatternEvidence[]
  affectedSprints: string[]
  affectedActors: string[]
  suggestedAction: string
  sprintCount: number
  firstHalfCount: number
  secondHalfCount: number
  actionPath: ActionPath
}

function finalize(
  draft: Draft,
  windowCount: number,
  detectedAt: string,
): DetectedPattern {
  return DetectedPatternSchema.parse({
    patternId: draft.patternId,
    severity: draft.severity,
    trend: draft.trend,
    title: draft.title,
    description: draft.description,
    evidence: draft.evidence,
    affectedSprints: draft.affectedSprints,
    affectedActors: draft.affectedActors,
    suggestedAction: draft.suggestedAction,
    detectedAt,
    active: true,
    sprintCount: draft.sprintCount,
    windowCount,
    trendDetail: {
      firstHalfCount: draft.firstHalfCount,
      secondHalfCount: draft.secondHalfCount,
    },
    actionPath: draft.actionPath,
  })
}

/** Spec severity formula: ratio tiers against config thresholds. */
function severityForRatio(
  matchCount: number,
  total: number,
  config: TeamConfig,
): PatternSeverity {
  // Callers guarantee total > 0 (empty input returns early).
  const ratio = matchCount / total
  if (ratio >= config.thresholds.criticalSprintRatio) return 'critical'
  if (ratio >= config.thresholds.highSprintRatio) return 'high'
  return 'medium'
}

/** Sum of a 0/1 (or count) series in first/second half (split at floor(n/2)). */
function halves(series: readonly number[]): { first: number; second: number } {
  const mid = Math.floor(series.length / 2)
  return {
    first: series.slice(0, mid).reduce((sum, v) => sum + v, 0),
    second: series.slice(mid).reduce((sum, v) => sum + v, 0),
  }
}

function summariesOf(snapshots: readonly SprintSnapshot[]): Map<string, string> {
  const map = new Map<string, string>()
  for (const snapshot of snapshots) {
    for (const issue of snapshot.issues) {
      if (!map.has(issue.key)) map.set(issue.key, issue.summary)
    }
  }
  return map
}

/** Done-transition timestamp for an issue: last done-status history entry, else completedAt. */
function doneTimestampOf(issue: SprintSnapshot['issues'][number]): string | null {
  let found: string | null = null
  for (const change of issue.statusHistory) {
    if (DONE_STATUSES.includes(change.status)) found = change.timestamp
  }
  return found ?? issue.completedAt
}

/** Late-completion fraction for one snapshot per config late-window definition. */
function latePercentageOf(snapshot: SprintSnapshot, config: TeamConfig): number {
  const startMs = Date.parse(snapshot.startDate)
  const endMs = Date.parse(snapshot.endDate)
  const lateStartMs = endMs - (endMs - startMs) * config.thresholds.lateWindowPercent
  let completed = 0
  let late = 0
  for (const issue of snapshot.issues) {
    const doneTs = doneTimestampOf(issue)
    if (doneTs === null) continue
    completed += 1
    if (Date.parse(doneTs) >= lateStartMs) late += 1
  }
  return completed === 0 ? 0 : late / completed
}

/** resolver -> externally-blocked issues resolved, for one snapshot (P5). */
function blockedResolverCounts(snapshot: SprintSnapshot): Map<string, number> {
  const blockerKeys = new Set(snapshot.externalBlockers.map((b) => b.issueKey))
  const completedKeys = new Set(snapshot.completedIssueKeys)
  const counts = new Map<string, number>()
  for (const issue of snapshot.issues) {
    if (issue.resolverAccountId === null) continue
    if (!completedKeys.has(issue.key)) continue
    if (issue.externalBlockerTeamId === null && !blockerKeys.has(issue.key)) continue
    counts.set(issue.resolverAccountId, (counts.get(issue.resolverAccountId) ?? 0) + 1)
  }
  return counts
}

/** Keys carried over from sprint i into planned of sprint i+1 (P6/P3). */
function carryPairKeysAt(
  snapshots: readonly SprintSnapshot[],
  index: number,
): Set<string> {
  const current = snapshots[index] as SprintSnapshot
  const next = snapshots[index + 1]
  if (next === undefined) return new Set()
  const plannedNext = new Set(next.plannedIssueKeys)
  return new Set(current.carriedOverIssueKeys.filter((key) => plannedNext.has(key)))
}

/** Which patterns "fire" at snapshot index i (single-sprint predicates; P3). */
function firedPatternIdsAt(
  snapshots: readonly SprintSnapshot[],
  index: number,
  config: TeamConfig,
  latePercentages: readonly number[],
): Set<PatternType> {
  const snapshot = snapshots[index] as SprintSnapshot
  const fired = new Set<PatternType>()
  if (snapshot.externalBlockers.some((b) => b.blockerTeamId !== UNKNOWN_TEAM)) {
    fired.add('recurring-external-blocker')
  }
  if (snapshot.injectors.some((r) => r.injectorTeamId !== UNKNOWN_TEAM)) {
    fired.add('chronic-scope-injection')
  }
  if (blockedResolverCounts(snapshot).size > 0) fired.add('bottleneck-person')
  if (carryPairKeysAt(snapshots, index).size > 0) fired.add('carry-over-cascade')
  const latePct = latePercentages[index] as number
  if (latePct >= config.thresholds.lateCompletionThreshold) {
    fired.add('late-completion-clustering')
  }
  const distinctTeams = new Set(
    snapshot.externalBlockers
      .map((b) => b.blockerTeamId)
      .filter((teamId) => teamId !== UNKNOWN_TEAM),
  )
  if (distinctTeams.size >= 3) fired.add('dependency-concentration')
  const rates = snapshots.map((s) => s.completionRate)
  if (
    index >= 2 &&
    (rates[index] as number) < (rates[index - 1] as number) &&
    (rates[index - 1] as number) < (rates[index - 2] as number)
  ) {
    fired.add('velocity-decay')
  }
  return fired
}

export function detectPatterns(
  snapshotsInput: readonly SprintSnapshot[],
  config: TeamConfig,
  retroActions: readonly RetroAction[] = [],
  detectedAt: string = new Date().toISOString(),
): DetectedPattern[] {
  const snapshots = [...snapshotsInput].sort(
    (a, b) => Date.parse(a.startDate) - Date.parse(b.startDate),
  )
  const total = snapshots.length
  if (total === 0) return []
  const minSprints = config.thresholds.minSprintsForPattern
  const summaries = summariesOf(snapshots)
  const latePercentages = snapshots.map((s) => latePercentageOf(s, config))
  const patterns: DetectedPattern[] = []
  const push = (draft: Draft): void => {
    patterns.push(finalize(draft, total, detectedAt))
  }

  // ---- P1: recurring external blocker, per blocker team ----
  const blockerSeries = new Map<string, number[]>()
  const blockerTeamNames = new Map<string, string>()
  const blockerActors = new Map<string, Map<string, string>>()
  snapshots.forEach((snapshot, idx) => {
    const perSprint = new Map<string, number>()
    for (const record of snapshot.externalBlockers) {
      if (record.blockerTeamId === UNKNOWN_TEAM) continue
      perSprint.set(record.blockerTeamId, (perSprint.get(record.blockerTeamId) ?? 0) + 1)
      if (!blockerTeamNames.has(record.blockerTeamId)) {
        blockerTeamNames.set(record.blockerTeamId, record.blockerTeamName)
      }
      const actors = blockerActors.get(record.blockerTeamId) ?? new Map<string, string>()
      actors.set(record.blockerAccountId, record.blockerTeamName)
      blockerActors.set(record.blockerTeamId, actors)
    }
    for (const [teamId, count] of perSprint) {
      const series = blockerSeries.get(teamId) ?? snapshots.map(() => 0)
      series[idx] = count
      blockerSeries.set(teamId, series)
    }
  })
  for (const [teamId, series] of blockerSeries) {
    const firedIdx = series.flatMap((count, i) => (count > 0 ? [i] : []))
    if (firedIdx.length < minSprints) continue
    const teamName = blockerTeamNames.get(teamId) as string
    const split = halves(series.map((c) => (c > 0 ? 1 : 0)))
    push({
      patternId: 'recurring-external-blocker',
      severity: severityForRatio(firedIdx.length, total, config),
      trend: computeTrend(series),
      title: `Recurring External Blocker — ${teamName}`,
      description: `${teamName} blocked this team in ${firedIdx.length} of ${total} sprints.`,
      evidence: firedIdx.map((i) => {
        const s = snapshots[i] as SprintSnapshot
        return {
          sprintId: s.sprintId,
          sprintName: s.sprintName,
          detail: `${teamName} blocked ${series[i]} issue(s)`,
          metric: series[i] as number,
        }
      }),
      affectedSprints: firedIdx.map((i) => (snapshots[i] as SprintSnapshot).sprintId),
      affectedActors: [teamId],
      suggestedAction: `Escalate recurring blocks from ${teamName} with their lead.`,
      sprintCount: firedIdx.length,
      firstHalfCount: split.first,
      secondHalfCount: split.second,
      actionPath: {
        people: [...(blockerActors.get(teamId) as Map<string, string>).entries()].map(([accountId, name]) => ({
          accountId,
          name,
          role: 'external-blocker',
          teamName,
        })),
        issues: [...new Set(snapshots.flatMap((s) => s.externalBlockers))]
          .filter((r) => r.blockerTeamId === teamId)
          .map((r) => ({ key: r.issueKey, summary: summaries.get(r.issueKey) ?? '' }))
          .filter((issue, i, arr) => arr.findIndex((x) => x.key === issue.key) === i),
        suggestion: `Raise the recurring blocks from ${teamName} in the next cross-team sync.`,
      },
    })
  }

  // ---- P2: chronic scope injection, per team + per individual ----
  const injectorTeamSeries = new Map<string, number[]>()
  const injectorTeamNames = new Map<string, string>()
  const injectorPersonSeries = new Map<string, number[]>()
  const injectorPersonTeams = new Map<string, string>()
  snapshots.forEach((snapshot, idx) => {
    const perTeam = new Map<string, number>()
    const perPerson = new Map<string, number>()
    for (const record of snapshot.injectors) {
      if (record.injectorTeamId !== UNKNOWN_TEAM) {
        perTeam.set(record.injectorTeamId, (perTeam.get(record.injectorTeamId) ?? 0) + 1)
        if (!injectorTeamNames.has(record.injectorTeamId)) {
          injectorTeamNames.set(record.injectorTeamId, record.injectorTeamName)
        }
      }
      perPerson.set(record.injectorAccountId, (perPerson.get(record.injectorAccountId) ?? 0) + 1)
      if (!injectorPersonTeams.has(record.injectorAccountId)) {
        injectorPersonTeams.set(record.injectorAccountId, record.injectorTeamName)
      }
    }
    for (const [teamId, count] of perTeam) {
      const series = injectorTeamSeries.get(teamId) ?? snapshots.map(() => 0)
      series[idx] = count
      injectorTeamSeries.set(teamId, series)
    }
    for (const [accountId, count] of perPerson) {
      const series = injectorPersonSeries.get(accountId) ?? snapshots.map(() => 0)
      series[idx] = count
      injectorPersonSeries.set(accountId, series)
    }
  })
  for (const [teamId, series] of injectorTeamSeries) {
    const firedIdx = series.flatMap((count, i) => (count > 0 ? [i] : []))
    if (firedIdx.length < minSprints) continue
    const teamName = injectorTeamNames.get(teamId) as string
    const split = halves(series.map((c) => (c > 0 ? 1 : 0)))
    push({
      patternId: 'chronic-scope-injection',
      severity: severityForRatio(firedIdx.length, total, config),
      trend: computeTrend(series),
      title: `Chronic Scope Injection — ${teamName}`,
      description: `${teamName} injected scope in ${firedIdx.length} of ${total} sprints.`,
      evidence: firedIdx.map((i) => {
        const s = snapshots[i] as SprintSnapshot
        return {
          sprintId: s.sprintId,
          sprintName: s.sprintName,
          detail: `${teamName} injected ${series[i]} issue(s)`,
          metric: series[i] as number,
        }
      }),
      affectedSprints: firedIdx.map((i) => (snapshots[i] as SprintSnapshot).sprintId),
      affectedActors: [teamId],
      suggestedAction: `Agree an intake protocol with ${teamName} before sprint planning.`,
      sprintCount: firedIdx.length,
      firstHalfCount: split.first,
      secondHalfCount: split.second,
      actionPath: {
        people: snapshots
          .flatMap((s) => s.injectors)
          .filter((r) => r.injectorTeamId === teamId)
          .map((r) => ({
            accountId: r.injectorAccountId,
            name: r.injectorAccountId,
            role: 'injector',
            teamName,
          }))
          .filter((p, i, arr) => arr.findIndex((x) => x.accountId === p.accountId) === i),
        issues: snapshots
          .flatMap((s) => s.injectors)
          .filter((r) => r.injectorTeamId === teamId)
          .map((r) => ({ key: r.issueKey, summary: summaries.get(r.issueKey) ?? '' }))
          .filter((issue, i, arr) => arr.findIndex((x) => x.key === issue.key) === i),
        suggestion: 'Route mid-sprint additions from this team through the Scrum Master.',
      },
    })
  }
  for (const [accountId, series] of injectorPersonSeries) {
    const firedIdx = series.flatMap((count, i) => (count > 0 ? [i] : []))
    if (firedIdx.length < minSprints) continue
    const teamName = injectorPersonTeams.get(accountId) as string
    const split = halves(series.map((c) => (c > 0 ? 1 : 0)))
    push({
      patternId: 'chronic-scope-injection',
      severity: severityForRatio(firedIdx.length, total, config),
      trend: computeTrend(series),
      title: `Chronic Scope Injection — ${accountId}`,
      description: `${accountId} injected scope in ${firedIdx.length} of ${total} sprints.`,
      evidence: firedIdx.map((i) => {
        const s = snapshots[i] as SprintSnapshot
        return {
          sprintId: s.sprintId,
          sprintName: s.sprintName,
          detail: `${accountId} injected ${series[i]} issue(s)`,
          metric: series[i] as number,
        }
      }),
      affectedSprints: firedIdx.map((i) => (snapshots[i] as SprintSnapshot).sprintId),
      affectedActors: [accountId],
      suggestedAction: 'Talk to this injector about mid-sprint additions.',
      sprintCount: firedIdx.length,
      firstHalfCount: split.first,
      secondHalfCount: split.second,
      actionPath: {
        people: [
          { accountId, name: accountId, role: 'injector', teamName },
        ],
        issues: snapshots
          .flatMap((s) => s.injectors)
          .filter((r) => r.injectorAccountId === accountId)
          .map((r) => ({ key: r.issueKey, summary: summaries.get(r.issueKey) ?? '' }))
          .filter((issue, i, arr) => arr.findIndex((x) => x.key === issue.key) === i),
        suggestion: 'Agree a direct intake protocol with this person.',
      },
    })
  }

  // ---- P3: retro action not followed through (always critical) ----
  const firedBySprint = snapshots.map((_, i) =>
    firedPatternIdsAt(snapshots, i, config, latePercentages),
  )
  for (const action of retroActions) {
    if (action.patternId === null) continue
    const linkedPatternId = action.patternId
    const originIdx = snapshots.findIndex((s) => s.sprintId === action.sprintId)
    if (originIdx === -1) continue
    const violatingIdx = [originIdx + 1, originIdx + 2].filter(
      (i) => i < total && (firedBySprint[i] as Set<PatternType>).has(linkedPatternId),
    )
    if (violatingIdx.length === 0) continue
    const binary = snapshots.map((_, i) => (violatingIdx.includes(i) ? 1 : 0))
    const split = halves(binary)
    const origin = snapshots[originIdx] as SprintSnapshot
    push({
      patternId: 'retro-not-followed',
      severity: 'critical',
      trend: 'worsening',
      title: 'Retro Action Not Followed Through',
      description: `Retro action "${action.actionText}" (added in ${origin.sprintName}) was not followed through.`,
      evidence: [
        {
          sprintId: origin.sprintId,
          sprintName: origin.sprintName,
          detail: `Retro action added: ${action.actionText}`,
          metric: null,
        },
        ...violatingIdx.map((i) => {
          const s = snapshots[i] as SprintSnapshot
          return {
            sprintId: s.sprintId,
            sprintName: s.sprintName,
            detail: `Pattern ${linkedPatternId} fired again after the retro action`,
            metric: null,
          }
        }),
      ],
      affectedSprints: violatingIdx.map((i) => (snapshots[i] as SprintSnapshot).sprintId),
      affectedActors: action.ownerAccountId === null ? [] : [action.ownerAccountId],
      suggestedAction: 'Revisit this retro action with its owner immediately.',
      sprintCount: violatingIdx.length,
      firstHalfCount: split.first,
      secondHalfCount: split.second,
      actionPath: {
        people:
          action.ownerAccountId === null
            ? []
            : [
                {
                  accountId: action.ownerAccountId,
                  name: action.ownerAccountId,
                  role: 'retro-owner',
                  teamName: origin.teamName,
                },
              ],
        issues: [],
        suggestion: 'Re-commit to the retro action or replace it with a stronger one.',
      },
    })
  }

  // ---- P4: velocity decay ----
  if (total >= 3) {
    const rates = snapshots.map((s) => s.completionRate)
    const last3 = rates.slice(-3)
    const declining =
      (last3[1] as number) < (last3[0] as number) &&
      (last3[2] as number) < (last3[1] as number)
    if (declining) {
      const drop = (last3[0] as number) - (last3[2] as number)
      const severity: PatternSeverity =
        drop > 0.2 ? 'critical' : drop > 0.1 ? 'high' : 'medium'
      let trend: PatternTrend = 'worsening'
      if (total >= 6) {
        const slopeOf = (xs: readonly number[]): number =>
          ((xs[xs.length - 1] as number) - (xs[0] as number)) / (xs.length - 1)
        const lastSlope = slopeOf(last3)
        const priorSlope = slopeOf(rates.slice(-6, -3))
        trend = lastSlope < priorSlope ? 'worsening' : 'improving'
      }
      const declineSeries = rates.map((rate, i) =>
        i > 0 && rate < (rates[i - 1] as number) ? 1 : 0,
      )
      const split = halves(declineSeries)
      const window = snapshots.slice(-3)
      push({
        patternId: 'velocity-decay',
        severity,
        trend,
        title: 'Velocity Decay',
        description: `Completion rate declined for 3 consecutive sprints (${Math.round(
          ((last3[0] as number) - (last3[2] as number)) * 100,
        )} points).`,
        evidence: window.map((s) => ({
          sprintId: s.sprintId,
          sprintName: s.sprintName,
          detail: `Completion rate ${Math.round(s.completionRate * 100)}%`,
          metric: Math.round(s.completionRate * 100),
        })),
        affectedSprints: window.map((s) => s.sprintId),
        affectedActors: [],
        suggestedAction: 'Investigate why completion is trending down over the last 3 sprints.',
        sprintCount: 3,
        firstHalfCount: split.first,
        secondHalfCount: split.second,
        actionPath: {
          people: [],
          issues: [],
          suggestion: 'Review capacity and carry-over at the next planning session.',
        },
      })
    }
  }

  // ---- P5: bottleneck person ----
  const bottleneckSeries = new Map<string, number[]>()
  snapshots.forEach((snapshot, idx) => {
    for (const [accountId, count] of blockedResolverCounts(snapshot)) {
      const series = bottleneckSeries.get(accountId) ?? snapshots.map(() => 0)
      series[idx] = count
      bottleneckSeries.set(accountId, series)
    }
  })
  for (const [accountId, series] of bottleneckSeries) {
    const firedIdx = series.flatMap((count, i) => (count > 0 ? [i] : []))
    if (firedIdx.length < minSprints) continue
    const split = halves(series.map((c) => (c > 0 ? 1 : 0)))
    const people = [
      { accountId, name: accountId, role: 'bottleneck', teamName: '' },
    ]
    push({
      patternId: 'bottleneck-person',
      severity: severityForRatio(firedIdx.length, total, config),
      trend: computeTrend(series),
      title: `Bottleneck Person — ${accountId}`,
      description: `${accountId} was the resolver for externally-blocked work in ${firedIdx.length} of ${total} sprints.`,
      evidence: firedIdx.map((i) => {
        const s = snapshots[i] as SprintSnapshot
        return {
          sprintId: s.sprintId,
          sprintName: s.sprintName,
          detail: `${accountId} resolved ${series[i]} externally-blocked issue(s)`,
          metric: series[i] as number,
        }
      }),
      affectedSprints: firedIdx.map((i) => (snapshots[i] as SprintSnapshot).sprintId),
      affectedActors: [accountId],
      suggestedAction: 'Distribute externally-blocked resolutions beyond this one person.',
      sprintCount: firedIdx.length,
      firstHalfCount: split.first,
      secondHalfCount: split.second,
      actionPath: {
        people,
        issues: snapshots
          .flatMap((s) =>
            s.issues
              .filter(
                (issue) =>
                  issue.resolverAccountId === accountId &&
                  s.completedIssueKeys.includes(issue.key) &&
                  (issue.externalBlockerTeamId !== null ||
                    s.externalBlockers.some((b) => b.issueKey === issue.key)),
              )
              .map((issue) => ({ key: issue.key, summary: issue.summary })),
          )
          .filter((issue, i, arr) => arr.findIndex((x) => x.key === issue.key) === i),
        suggestion: 'Pair this resolver with backups so unblocking does not depend on one person.',
      },
    })
  }

  // ---- P6: carry-over cascade, per issue streak ----
  const allKeys = new Set(snapshots.flatMap((s) => s.carriedOverIssueKeys))
  for (const key of allKeys) {
    let bestStart = -1
    let bestLength = 0
    let currentStart = -1
    let currentLength = 0
    for (let i = 0; i < total; i += 1) {
      if (carryPairKeysAt(snapshots, i).has(key)) {
        if (currentLength === 0) currentStart = i
        currentLength += 1
        if (currentLength > bestLength) {
          bestLength = currentLength
          bestStart = currentStart
        }
      } else {
        currentLength = 0
      }
    }
    const streakSprints = bestLength + 1
    if (bestLength < 2) continue
    const severity: PatternSeverity =
      streakSprints >= 6 ? 'critical' : streakSprints >= 4 ? 'high' : 'medium'
    const binary = snapshots.map((_, i) => (carryPairKeysAt(snapshots, i).has(key) ? 1 : 0))
    const split = halves(binary)
    const streakSprintIdx = Array.from({ length: streakSprints }, (_, k) => bestStart + k)
    const summary = summaries.get(key) ?? ''
    push({
      patternId: 'carry-over-cascade',
      severity,
      trend: computeTrend(binary),
      title: `Carry-Over Cascade — ${key}`,
      description: `${key} has carried over ${streakSprints} consecutive sprints.`,
      evidence: streakSprintIdx.map((i, k) => {
        const s = snapshots[i] as SprintSnapshot
        return {
          sprintId: s.sprintId,
          sprintName: s.sprintName,
          detail: `${key} carried over in ${s.sprintName}`,
          metric: k + 1,
        }
      }),
      affectedSprints: streakSprintIdx.map((i) => (snapshots[i] as SprintSnapshot).sprintId),
      affectedActors: [],
      suggestedAction: `Scope ${key} down or split it before the next sprint.`,
      sprintCount: streakSprints,
      firstHalfCount: split.first,
      secondHalfCount: split.second,
      actionPath: {
        people: [],
        issues: [{ key, summary }],
        suggestion: 'Break this issue into smaller pieces or descope it explicitly.',
      },
    })
  }

  // ---- P7: late completion clustering ----
  const lateQualifyingIdx = latePercentages.flatMap((pct, i) =>
    pct >= config.thresholds.lateCompletionThreshold ? [i] : [],
  )
  if (lateQualifyingIdx.length >= minSprints) {
    const split = halves(
      latePercentages.map((pct) =>
        pct >= config.thresholds.lateCompletionThreshold ? 1 : 0,
      ),
    )
    push({
      patternId: 'late-completion-clustering',
      severity: severityForRatio(lateQualifyingIdx.length, total, config),
      trend: computeTrend(latePercentages),
      title: 'Late Completion Clustering',
      description: `Sprints finished most work late in ${lateQualifyingIdx.length} of ${total} sprints.`,
      evidence: lateQualifyingIdx.map((i) => {
        const s = snapshots[i] as SprintSnapshot
        return {
          sprintId: s.sprintId,
          sprintName: s.sprintName,
          detail: `${Math.round((latePercentages[i] as number) * 100)}% of completions landed in the late window`,
          metric: Math.round((latePercentages[i] as number) * 100),
        }
      }),
      affectedSprints: lateQualifyingIdx.map((i) => (snapshots[i] as SprintSnapshot).sprintId),
      affectedActors: [],
      suggestedAction: 'Pull work into smaller slices so completions spread across the sprint.',
      sprintCount: lateQualifyingIdx.length,
      firstHalfCount: split.first,
      secondHalfCount: split.second,
      actionPath: {
        people: [],
        issues: [],
        suggestion: 'Add a mid-sprint checkpoint to surface late-finishing work early.',
      },
    })
  }

  // ---- P8: cross-team dependency concentration ----
  const distinctTeamsPerSprint = snapshots.map(
    (s) =>
      new Set(
        s.externalBlockers
          .map((b) => b.blockerTeamId)
          .filter((teamId) => teamId !== UNKNOWN_TEAM),
      ),
  )
  const concentratedIdx = distinctTeamsPerSprint.flatMap((teams, i) =>
    teams.size >= 3 ? [i] : [],
  )
  if (concentratedIdx.length >= 2) {
    const maxDistinct = Math.max(...distinctTeamsPerSprint.map((t) => t.size))
    const severity: PatternSeverity =
      maxDistinct >= 5 || concentratedIdx.length >= 4
        ? 'critical'
        : maxDistinct >= 4 || concentratedIdx.length >= 3
          ? 'high'
          : 'medium'
    const split = halves(distinctTeamsPerSprint.map((t) => (t.size >= 3 ? 1 : 0)))
    const allTeams = [
      ...new Set(concentratedIdx.flatMap((i) => [...(distinctTeamsPerSprint[i] as Set<string>)])),
    ]
    push({
      patternId: 'dependency-concentration',
      severity,
      trend: computeTrend(distinctTeamsPerSprint.map((t) => t.size)),
      title: 'Cross-Team Dependency Concentration',
      description: `This team depended on 3+ external teams in ${concentratedIdx.length} sprints.`,
      evidence: concentratedIdx.map((i) => {
        const s = snapshots[i] as SprintSnapshot
        const teams = distinctTeamsPerSprint[i] as Set<string>
        const perTeam = [...teams]
          .map((teamId) => {
            const n = s.externalBlockers.filter((b) => b.blockerTeamId === teamId).length
            return `${teamId}: ${n}`
          })
          .join(', ')
        return {
          sprintId: s.sprintId,
          sprintName: s.sprintName,
          detail: `Blocked by ${perTeam}`,
          metric: teams.size,
        }
      }),
      affectedSprints: concentratedIdx.map((i) => (snapshots[i] as SprintSnapshot).sprintId),
      affectedActors: allTeams,
      suggestedAction: 'Reduce single-sprint dependency spread by sequencing cross-team work earlier.',
      sprintCount: concentratedIdx.length,
      firstHalfCount: split.first,
      secondHalfCount: split.second,
      actionPath: {
        people: allTeams.map((teamId) => ({
          accountId: teamId,
          name: teamId,
          role: 'external-team',
          teamName: teamId,
        })),
        issues: snapshots
          .flatMap((s) => s.externalBlockers)
          .map((r) => ({ key: r.issueKey, summary: summaries.get(r.issueKey) ?? '' }))
          .filter((issue, i, arr) => arr.findIndex((x) => x.key === issue.key) === i),
        suggestion: 'Map upcoming cross-team dependencies before sprint planning.',
      },
    })
  }

  return patterns
}
