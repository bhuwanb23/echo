import { z } from 'zod'

import { listSprints } from '../api/jiraAgile.js'
import { resolveTeamAttribution } from '../api/teamworkGraph.js'
import { defaultForgeTransport } from '../api/transport.js'
import type { ForgeTransport } from '../api/transport.js'
import { buildResolverIndex, persistResolverIndex } from '../engine/resolverIndex.js'
import { forgeStorage } from '../storage/forgeStorage.js'
import type { ForgeStorage } from '../storage/forgeStorage.js'
import type {
  DetectedPattern,
  HandlerEvent,
  IssueIndexEntry,
  PatternSeverity,
  PatternTrend,
  ResolverIndex,
  SprintSnapshot,
  TeamConfig,
} from '../types/index.js'
import { createDefaultTeamConfig } from '../types/index.js'
import { log } from '../utils/logger.js'

/**
 * Shared plumbing for Phase 4 action handlers. Handlers are factories over
 * injected deps (storage/transport/clock) so tests run fully offline; the
 * manifest-bound exports wire the production defaults.
 */

export interface ActionDeps {
  storage: ForgeStorage
  transport: ForgeTransport
  nowIso: () => string
}

export function resolveDeps(partial?: Partial<ActionDeps>): ActionDeps {
  return {
    storage: partial?.storage ?? forgeStorage,
    transport: partial?.transport ?? defaultForgeTransport,
    nowIso: partial?.nowIso ?? (() => new Date().toISOString()),
  }
}

export function parsePayload<T>(
  schema: { parse(data: unknown): T },
  event: HandlerEvent,
): T {
  return schema.parse(event.payload ?? {})
}

/**
 * Manifest string inputs arrive as comma-separated strings; direct callers
 * may pass real arrays. Accept both, trim, drop empties.
 */
export const stringListSchema = z.preprocess((value) => {
  if (typeof value === 'string') {
    return value
      .split(',')
      .map((part) => part.trim())
      .filter((part) => part.length > 0)
  }
  return value
}, z.array(z.string()))

const SEVERITY_RANK: Record<PatternSeverity, number> = {
  critical: 0,
  high: 1,
  medium: 2,
}

const TREND_RANK: Record<PatternTrend, number> = {
  worsening: 0,
  new: 1,
  stable: 2,
  improving: 3,
}

/** Canonical pattern ordering: severity → trend → sprintCount → patternId. */
export function sortPatterns(patterns: readonly DetectedPattern[]): DetectedPattern[] {
  return [...patterns].sort((a, b) => {
    if (SEVERITY_RANK[a.severity] !== SEVERITY_RANK[b.severity]) {
      return SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity]
    }
    if (TREND_RANK[a.trend] !== TREND_RANK[b.trend]) {
      return TREND_RANK[a.trend] - TREND_RANK[b.trend]
    }
    if (a.sprintCount !== b.sprintCount) return b.sprintCount - a.sprintCount
    return a.patternId.localeCompare(b.patternId)
  })
}

export function omitUndefined<T extends Record<string, unknown>>(value: T): Partial<T> {
  const out: Record<string, unknown> = {}
  for (const [key, entry] of Object.entries(value)) {
    if (entry !== undefined) out[key] = entry
  }
  return out as Partial<T>
}

/** Existing config, or a persisted default for first-time teams. */
export async function loadConfigOrDefault(
  storage: ForgeStorage,
  teamId: string,
  boardId: number,
): Promise<TeamConfig> {
  const existing = await storage.getConfig(teamId)
  if (existing !== null) return existing
  const created = createDefaultTeamConfig(teamId, boardId)
  await storage.setConfig(teamId, created)
  return created
}

/** Upsert a team into the org registry (preserves a known non-empty name). */
export async function registerTeam(
  storage: ForgeStorage,
  teamId: string,
  teamName?: string,
): Promise<void> {
  const entries = await storage.getTeamRegistry() ?? []
  const existing = entries.find((entry) => entry.teamId === teamId)
  const name =
    teamName !== undefined && teamName !== ''
      ? teamName
      : (existing?.teamName ?? '')
  const next =
    existing === undefined
      ? [...entries, { teamId, teamName: name }]
      : entries.map((entry) =>
          entry.teamId === teamId ? { teamId, teamName: name } : entry,
        )
  await storage.setTeamRegistry(next)
}

export interface EnumerateOptions {
  limit?: number
  includeSprintId?: string
}

/**
 * Stored snapshots for one team, enumerated from Jira's sprint list
 * (storage has no key scan). Missing snapshots are skipped; result is
 * chronological by startDate, capped to the last `limit` sprint ids
 * (plus `includeSprintId` when given, e.g. a just-saved active sprint).
 */
export async function enumerateTeamSnapshots(
  deps: ActionDeps,
  teamId: string,
  boardId: number,
  options: EnumerateOptions = {},
): Promise<SprintSnapshot[]> {
  const limit = options.limit ?? 20
  const sprints = await listSprints(boardId, {}, deps.transport)
  const sorted = [...sprints].sort((a, b) =>
    (a.startDate ?? '').localeCompare(b.startDate ?? ''),
  )
  const candidateIds = sorted.map((s) => String(s.id))
  let selected = candidateIds.slice(-limit)
  if (
    options.includeSprintId !== undefined &&
    !selected.includes(options.includeSprintId)
  ) {
    selected = [...selected, options.includeSprintId]
  }
  const snapshots: SprintSnapshot[] = []
  for (const sprintId of selected) {
    const snapshot = await deps.storage.getSnapshot(teamId, sprintId)
    if (snapshot !== null) snapshots.push(snapshot)
  }
  snapshots.sort((a, b) => a.startDate.localeCompare(b.startDate))
  return snapshots
}

/** Snapshots across every registered team that has a config. */
export async function enumerateAllSnapshots(deps: ActionDeps): Promise<SprintSnapshot[]> {
  const registry = await deps.storage.getTeamRegistry() ?? []
  const all: SprintSnapshot[] = []
  for (const entry of registry) {
    const config = await deps.storage.getConfig(entry.teamId)
    if (config === null) continue
    const snapshots = await enumerateTeamSnapshots(deps, entry.teamId, config.boardId)
    all.push(...snapshots)
  }
  return all
}

export async function rebuildResolverIndex(deps: ActionDeps): Promise<ResolverIndex> {
  const snapshots = await enumerateAllSnapshots(deps)
  const index = await buildResolverIndex(snapshots, { transport: deps.transport })
  await persistResolverIndex(deps.storage, index)
  return index
}

/** Resolver rebuild that never fails the calling action. */
export async function bestEffortRebuildResolverIndex(deps: ActionDeps): Promise<void> {
  try {
    await rebuildResolverIndex(deps)
  } catch (err) {
    log('warn', 'resolver index rebuild failed; continuing', {
      error: err instanceof Error ? err.message : String(err),
    })
  }
}

/**
 * Display name for a team: latest stored snapshot → Scrum Master attribution
 * → teamId. (TeamConfig carries no name; snapshots are authoritative.)
 */
export async function resolveTeamName(
  deps: ActionDeps,
  teamId: string,
  boardId: number,
  config: TeamConfig,
): Promise<string> {
  const snapshots = await enumerateTeamSnapshots(deps, teamId, boardId, { limit: 1 })
  const latest = snapshots[0]
  if (latest !== undefined) return latest.teamName
  if (config.scrumMasterAccountId !== null) {
    const attribution = await resolveTeamAttribution(
      config.scrumMasterAccountId,
      deps.transport,
    )
    if (attribution.teamId !== 'unknown') return attribution.teamName
  }
  return teamId
}

/**
 * Phase 6: write issue-index entries for the Issue Panel from the snapshot's
 * structural lists, gated on the corresponding pattern being ACTIVE in the
 * fresh detection. Entries for this sprint are replaced; patternIds union.
 * Patterns without a single-issue structural role (velocity-decay,
 * bottleneck-person, retro-not-followed, dependency-concentration) never
 * produce badges. Caller wraps best-effort.
 */
export async function enrichIssueIndex(
  storage: ForgeStorage,
  snapshot: SprintSnapshot,
  patterns: readonly DetectedPattern[],
  config: TeamConfig,
): Promise<void> {
  const active = new Set(
    patterns.filter((pattern) => pattern.active).map((pattern) => pattern.patternId),
  )
  if (active.size === 0) return

  const summaryByKey = new Map(snapshot.issues.map((issue) => [issue.key, issue.summary]))
  const additions = new Map<string, IssueIndexEntry[]>()
  const add = (issueKey: string, entry: IssueIndexEntry): void => {
    const list = additions.get(issueKey) ?? []
    list.push(entry)
    additions.set(issueKey, list)
  }
  const entry = (
    patternId: IssueIndexEntry['patternId'],
    role: IssueIndexEntry['role'],
    issueKey: string,
  ): IssueIndexEntry => ({
    patternId,
    role,
    sprintId: snapshot.sprintId,
    summary: summaryByKey.get(issueKey) ?? '',
  })

  if (active.has('carry-over-cascade')) {
    for (const issueKey of snapshot.carriedOverIssueKeys) {
      add(issueKey, entry('carry-over-cascade', 'carryOver', issueKey))
    }
  }
  if (active.has('chronic-scope-injection')) {
    for (const issueKey of snapshot.injectedIssueKeys) {
      add(issueKey, entry('chronic-scope-injection', 'injected', issueKey))
    }
  }
  if (active.has('recurring-external-blocker')) {
    for (const issue of snapshot.issues) {
      if (issue.externalBlockerTeamId !== null) {
        add(issue.key, entry('recurring-external-blocker', 'blocked', issue.key))
      }
    }
    for (const blocker of snapshot.externalBlockers) {
      add(blocker.issueKey, entry('recurring-external-blocker', 'blocker', blocker.issueKey))
    }
  }
  if (active.has('late-completion-clustering')) {
    const startMs = Date.parse(snapshot.startDate)
    const endMs = Date.parse(snapshot.endDate)
    const lateStartMs = endMs - (endMs - startMs) * config.thresholds.lateWindowPercent
    for (const issue of snapshot.issues) {
      if (issue.completedAt !== null && Date.parse(issue.completedAt) >= lateStartMs) {
        add(issue.key, entry('late-completion-clustering', 'lateCompleted', issue.key))
      }
    }
  }

  for (const [issueKey, newEntries] of additions) {
    const existing = (await storage.getIssueIndex(issueKey)) ?? {
      patternIds: [],
      teamId: snapshot.teamId,
      entries: [],
    }
    const entries = [
      ...existing.entries.filter((item) => item.sprintId !== snapshot.sprintId),
      ...newEntries,
    ]
    const patternIds = [
      ...new Set([...existing.patternIds, ...newEntries.map((item) => item.patternId)]),
    ]
    await storage.setIssueIndex(issueKey, { patternIds, teamId: existing.teamId, entries })
  }
}
