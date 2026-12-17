import {
  getTeamActiveProjects,
  getUserManager,
  resolveTeamAttribution,
} from '../api/teamworkGraph.js'
import type { TeamProject } from '../api/teamworkGraph.js'
import { getUserDisplayName } from '../api/jiraRest.js'
import { defaultForgeTransport } from '../api/transport.js'
import type { ForgeTransport } from '../api/transport.js'
import type { ForgeStorage } from '../storage/forgeStorage.js'
import type { ResolverIndex, ResolverRecord, SprintSnapshot } from '../types/index.js'
import { ResolverRecordSchema } from '../types/index.js'

/**
 * Resolver index engine (§3.3). Builds the org-wide accountId → ResolverRecord
 * map from already-fetched snapshots (enumeration belongs to the action
 * phase) and scores matches for findResolver. Team attribution uses the
 * never-throwing resolveTeamAttribution; display-name/manager enrichment
 * failures degrade to accountId/null instead of failing the build.
 */

const DAY_MS = 24 * 60 * 60 * 1000
const RECENCY_WINDOW_MS = 90 * DAY_MS

export interface BuildResolverIndexOptions {
  transport?: ForgeTransport
}

export interface ResolverMatchInput {
  labels?: string[]
  components?: string[]
  projectKey?: string
  /** Accepted per spec input; the §3.3 scoring formula does not use it. */
  blockerTeamId?: string
}

export interface MatchResolversOptions {
  transport?: ForgeTransport
  requestingTeamId?: string
  nowIso?: string
}

export interface ResolverMatch {
  record: ResolverRecord
  score: number
}

interface ResolverAccum {
  resolvedIssueKeys: string[]
  resolutionDaysSum: number
  resolutionCount: number
  labelCounts: Map<string, number>
  componentCounts: Map<string, number>
  lastResolvedAt: string
}

function topFive(counts: Map<string, number>): string[] {
  return [...counts.entries()]
    .sort((a, b) => {
      if (b[1] !== a[1]) return b[1] - a[1]
      if (a[0] < b[0]) return -1
      return a[0] > b[0] ? 1 : 0
    })
    .slice(0, 5)
    .map(([key]) => key)
}

function bump(counts: Map<string, number>, key: string): void {
  counts.set(key, (counts.get(key) ?? 0) + 1)
}

export async function buildResolverIndex(
  snapshots: readonly SprintSnapshot[],
  opts: BuildResolverIndexOptions = {},
): Promise<ResolverIndex> {
  const transport = opts.transport ?? defaultForgeTransport
  const accumulators = new Map<string, ResolverAccum>()
  for (const snapshot of snapshots) {
    const completedKeys = new Set(snapshot.completedIssueKeys)
    for (const issue of snapshot.issues) {
      if (issue.resolverAccountId === null) continue
      if (!completedKeys.has(issue.key)) continue
      if (issue.completedAt === null) continue
      const acc =
        accumulators.get(issue.resolverAccountId) ??
        ({
          resolvedIssueKeys: [],
          resolutionDaysSum: 0,
          resolutionCount: 0,
          labelCounts: new Map<string, number>(),
          componentCounts: new Map<string, number>(),
          lastResolvedAt: issue.completedAt,
        } satisfies ResolverAccum)
      acc.resolvedIssueKeys.push(issue.key)
      const days = Math.max(
        0,
        (Date.parse(issue.completedAt) - Date.parse(issue.addedAt)) / DAY_MS,
      )
      acc.resolutionDaysSum += days
      acc.resolutionCount += 1
      if (Date.parse(issue.completedAt) > Date.parse(acc.lastResolvedAt)) {
        acc.lastResolvedAt = issue.completedAt
      }
      for (const label of issue.labels) bump(acc.labelCounts, label)
      for (const component of issue.components) bump(acc.componentCounts, component)
      accumulators.set(issue.resolverAccountId, acc)
    }
  }

  const index: ResolverIndex = {}
  for (const [accountId, acc] of accumulators) {
    const team = await resolveTeamAttribution(accountId, transport)
    const displayName =
      (await getUserDisplayName(accountId, transport).catch(() => null)) ?? accountId
    const manager = await getUserManager(accountId, transport).catch(() => null)
    index[accountId] = ResolverRecordSchema.parse({
      accountId,
      displayName,
      teamId: team.teamId,
      teamName: team.teamName,
      managerId: manager?.accountId ?? null,
      managerName: manager?.displayName ?? null,
      resolvedIssueKeys: acc.resolvedIssueKeys,
      avgResolutionDays: acc.resolutionDaysSum / acc.resolutionCount,
      topLabels: topFive(acc.labelCounts),
      topComponents: topFive(acc.componentCounts),
      lastResolvedAt: acc.lastResolvedAt,
    })
  }
  return index
}

/** Persist a built resolver index to echo:org:resolver-index (§3.3). */
export async function persistResolverIndex(
  storage: ForgeStorage,
  index: ResolverIndex,
): Promise<void> {
  await storage.setResolverIndex(index)
}

export async function matchResolvers(
  index: ResolverIndex,
  input: ResolverMatchInput,
  opts: MatchResolversOptions = {},
): Promise<ResolverMatch[]> {
  const transport = opts.transport ?? defaultForgeTransport
  const nowMs = Date.parse(opts.nowIso ?? new Date().toISOString())
  const labels = input.labels ?? []
  const components = input.components ?? []
  const projectKey = input.projectKey

  const projectsCache = new Map<string, TeamProject[]>()
  const projectsFor = async (teamId: string): Promise<TeamProject[]> => {
    const cached = projectsCache.get(teamId)
    if (cached !== undefined) return cached
    const projects = await getTeamActiveProjects(teamId, transport).catch(() => [])
    projectsCache.set(teamId, projects)
    return projects
  }

  const scored: ResolverMatch[] = []
  for (const record of Object.values(index)) {
    let score = 0
    for (const label of labels) {
      if (record.topLabels.includes(label)) score += 3
    }
    for (const component of components) {
      if (record.topComponents.includes(component)) score += 3
    }
    if (projectKey !== undefined) {
      const projects = await projectsFor(record.teamId)
      if (
        projects.some(
          (project) => project.projectKey === projectKey || project.projectName === projectKey,
        )
      ) {
        score += 2
      }
    }
    if (Date.parse(record.lastResolvedAt) >= nowMs - RECENCY_WINDOW_MS) score += 1
    if (opts.requestingTeamId !== undefined && record.teamId !== opts.requestingTeamId) {
      score += 1
    }
    scored.push({ record, score })
  }

  const byScoreThenSpeed = (a: ResolverMatch, b: ResolverMatch): number => {
    if (b.score !== a.score) return b.score - a.score
    if (a.record.avgResolutionDays !== b.record.avgResolutionDays) {
      return a.record.avgResolutionDays - b.record.avgResolutionDays
    }
    if (a.record.accountId < b.record.accountId) return -1
    return a.record.accountId > b.record.accountId ? 1 : 0
  }
  scored.sort(byScoreThenSpeed)

  const top = scored[0]
  if (top === undefined) return []
  if (top.score === 0) {
    return [...scored]
      .sort((a, b) => {
        if (a.record.avgResolutionDays !== b.record.avgResolutionDays) {
          return a.record.avgResolutionDays - b.record.avgResolutionDays
        }
        if (a.record.accountId < b.record.accountId) return -1
        return a.record.accountId > b.record.accountId ? 1 : 0
      })
      .slice(0, 5)
  }
  return scored.slice(0, 5)
}
