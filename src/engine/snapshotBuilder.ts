import { getSprint, getSprintIssues } from '../api/jiraAgile.js'
import type { SprintIssue } from '../api/jiraAgile.js'
import { getIssueChangelog, getIssueDetail } from '../api/jiraRest.js'
import type { ChangelogEntry } from '../api/jiraRest.js'
import { resolveTeamAttribution } from '../api/teamworkGraph.js'
import { defaultForgeTransport } from '../api/transport.js'
import type { ForgeTransport } from '../api/transport.js'
import type { ForgeStorage } from '../storage/forgeStorage.js'
import type {
  BlockerRecord,
  InjectorRecord,
  IssueDetail as StoredIssueDetail,
  SprintSnapshot,
  StatusChange,
  TeamConfig,
} from '../types/index.js'
import { SprintSnapshotSchema } from '../types/index.js'

/**
 * Snapshot builder (§3.1). Fetches raw Jira + Teamwork Graph data for one
 * sprint and assembles a validated SprintSnapshot. Pure assembly lives in
 * buildSnapshot; persistence is the separate persistSnapshot step.
 *
 * Operationalizations (spec ambiguities, see Phase 3 status doc):
 * - Injector = author of the first Sprint-field changelog change, falling
 *   back to the issue reporter.
 * - External blocker = issuelink type 'is blocked by' whose inward issue's
 *   project key (issue-key prefix) differs from this issue's project.
 * - completionRate numerator counts ALL completed issues (incl. injected);
 *   denominator is planned only; result clamped to [0, 1].
 */

const DONE_STATUSES: readonly string[] = ['Done', 'Closed', 'Resolved']
const DAY_MS = 24 * 60 * 60 * 1000

export interface BuildSnapshotInput {
  teamId: string
  teamName: string
  boardId: number
  sprintId: number
  config: TeamConfig
}

interface DoneTransition {
  timestamp: string
  authorAccountId: string | null
}

interface SprintChange {
  created: string
  authorAccountId: string | null
}

function projectKeyOf(issueKey: string): string {
  const dash = issueKey.indexOf('-')
  return dash === -1 ? issueKey : issueKey.slice(0, dash)
}

function statusHistoryOf(entries: readonly ChangelogEntry[]): StatusChange[] {
  const history: StatusChange[] = []
  for (const entry of entries) {
    for (const item of entry.items) {
      if (item.field === 'status' && item.toString != null) {
        history.push({ status: item.toString, timestamp: entry.created })
      }
    }
  }
  history.sort((a, b) => Date.parse(a.timestamp) - Date.parse(b.timestamp))
  return history
}

/** Last transition INTO a done status, chronologically (entries sorted copies). */
function doneTransitionOf(entries: readonly ChangelogEntry[]): DoneTransition | null {
  const sorted = [...entries].sort(
    (a, b) => Date.parse(a.created) - Date.parse(b.created),
  )
  let found: DoneTransition | null = null
  for (const entry of sorted) {
    for (const item of entry.items) {
      if (item.field === 'status' && item.toString != null && DONE_STATUSES.includes(item.toString)) {
        found = { timestamp: entry.created, authorAccountId: entry.author?.accountId ?? null }
      }
    }
  }
  return found
}

/** Earliest changelog entry that changed the Sprint field (issue added/moved). */
function sprintChangeOf(entries: readonly ChangelogEntry[]): SprintChange | null {
  const sorted = [...entries].sort(
    (a, b) => Date.parse(a.created) - Date.parse(b.created),
  )
  for (const entry of sorted) {
    if (entry.items.some((item) => item.field === 'Sprint')) {
      return { created: entry.created, authorAccountId: entry.author?.accountId ?? null }
    }
  }
  return null
}

export async function buildSnapshot(
  input: BuildSnapshotInput,
  transport: ForgeTransport = defaultForgeTransport,
): Promise<SprintSnapshot> {
  const sprint = await getSprint(input.boardId, input.sprintId, transport)
  const startIso = sprint.startDate ?? ''
  const endIso = sprint.endDate ?? sprint.completeDate ?? ''
  const boundIso = sprint.completeDate ?? endIso
  const startMs = Date.parse(startIso)
  const endMs = Date.parse(endIso)
  const boundMs = Date.parse(boundIso)
  const sprintClosed = sprint.state === 'closed' || sprint.completeDate != null

  const rawIssues = await getSprintIssues(input.sprintId, transport)

  const attributionCache = new Map<string, { teamId: string; teamName: string }>()
  const attribute = async (accountId: string): Promise<{ teamId: string; teamName: string }> => {
    const cached = attributionCache.get(accountId)
    if (cached !== undefined) return cached
    const resolved = await resolveTeamAttribution(accountId, transport)
    attributionCache.set(accountId, resolved)
    return resolved
  }
  const blockerAssigneeCache = new Map<string, string | null>()
  const blockerAssigneeOf = async (issueKey: string): Promise<string | null> => {
    const cached = blockerAssigneeCache.get(issueKey)
    if (cached !== undefined) return cached
    const detail = await getIssueDetail(issueKey, ['assignee'], transport)
    const accountId = detail.fields.assignee?.accountId ?? null
    blockerAssigneeCache.set(issueKey, accountId)
    return accountId
  }

  const issues: StoredIssueDetail[] = []
  const plannedIssueKeys: string[] = []
  const completedIssueKeys: string[] = []
  const carriedOverIssueKeys: string[] = []
  const injectedIssueKeys: string[] = []
  const externalBlockers: BlockerRecord[] = []
  const injectors: InjectorRecord[] = []
  let velocityPoints = 0
  let earlyCount = 0
  let middleCount = 0
  let lateCount = 0
  const durationMs = endMs - startMs
  const lateStartMs = endMs - durationMs * input.config.thresholds.lateWindowPercent
  const earlyEndMs = startMs + durationMs / 3

  for (const raw of rawIssues) {
    const built = await buildIssueDetail(raw, {
      startMs,
      boundMs,
      sprintClosed,
      startIso,
      boundIso,
      attribute,
      blockerAssigneeOf,
      transport,
    })
    issues.push(built.detail)
    if (built.planned) plannedIssueKeys.push(raw.key)
    if (built.detail.completedAt !== null) {
      completedIssueKeys.push(raw.key)
      velocityPoints += raw.fields.customfield_10016 ?? 0
      const doneMs = Date.parse(built.detail.completedAt)
      if (doneMs >= lateStartMs) lateCount += 1
      else if (doneMs < earlyEndMs) earlyCount += 1
      else middleCount += 1
    }
    if (built.carriedOver) carriedOverIssueKeys.push(raw.key)
    if (!built.planned) {
      injectedIssueKeys.push(raw.key)
      if (built.injector !== null) injectors.push(built.injector)
    }
    if (built.blocker !== null) externalBlockers.push(built.blocker)
  }

  const completionRate =
    plannedIssueKeys.length === 0
      ? 0
      : Math.min(1, completedIssueKeys.length / plannedIssueKeys.length)
  const velocity =
    input.config.velocityMetric === 'points' ? velocityPoints : completedIssueKeys.length

  return SprintSnapshotSchema.parse({
    sprintId: String(input.sprintId),
    sprintName: sprint.name,
    teamId: input.teamId,
    teamName: input.teamName,
    boardId: input.boardId,
    startDate: startIso,
    endDate: endIso,
    completedAt: sprint.completeDate ?? null,
    plannedIssueKeys,
    completedIssueKeys,
    carriedOverIssueKeys,
    injectedIssueKeys,
    issues,
    velocity,
    completionRate,
    externalBlockers,
    injectors,
    completionTiming: {
      earlyCount,
      middleCount,
      lateCount,
      latePercentage: completedIssueKeys.length === 0 ? 0 : lateCount / completedIssueKeys.length,
    },
    distinctExternalBlockerTeamCount: new Set(externalBlockers.map((b) => b.blockerTeamId)).size,
  })
}

interface IssueBuildContext {
  startMs: number
  boundMs: number
  sprintClosed: boolean
  startIso: string
  boundIso: string
  attribute: (accountId: string) => Promise<{ teamId: string; teamName: string }>
  blockerAssigneeOf: (issueKey: string) => Promise<string | null>
  transport: ForgeTransport
}

interface BuiltIssue {
  detail: StoredIssueDetail
  planned: boolean
  carriedOver: boolean
  blocker: BlockerRecord | null
  injector: InjectorRecord | null
}

async function buildIssueDetail(
  raw: SprintIssue,
  ctx: IssueBuildContext,
): Promise<BuiltIssue> {
  const fields = raw.fields
  const changelog = await getIssueChangelog(raw.key, ctx.transport)
  const createdIso = fields.created ?? ''
  const planned = Date.parse(createdIso) < ctx.startMs + DAY_MS
  const done = doneTransitionOf(changelog)
  const sprintChange = sprintChangeOf(changelog)
  const inDoneStatus = DONE_STATUSES.includes(fields.status?.name ?? '')
  // Single completion object: everything downstream reads from it, so no
  // unreachable null branches exist.
  const completion =
    inDoneStatus && done !== null && Date.parse(done.timestamp) <= ctx.boundMs ? done : null
  const completed = completion !== null
  const carriedOver = !completed && ctx.sprintClosed
  const addedAt = sprintChange?.created ?? (createdIso !== '' ? createdIso : ctx.startIso)
  const assigneeAccountId = fields.assignee?.accountId ?? null

  let blocker: BlockerRecord | null = null
  let externalBlockerTeamId: string | null = null
  let externalBlockerAccountId: string | null = null
  const blockerKeys = (fields.issuelinks ?? []).flatMap((link) =>
    link.type?.name === 'is blocked by' && link.inwardIssue != null
      ? [link.inwardIssue.key]
      : [],
  )
  const externalBlockerKey = blockerKeys.find(
    (key) => projectKeyOf(key) !== projectKeyOf(raw.key),
  )
  if (externalBlockerKey !== undefined) {
    const blockerAccountId = await ctx.blockerAssigneeOf(externalBlockerKey)
    if (blockerAccountId !== null) {
      const team = await ctx.attribute(blockerAccountId)
      blocker = {
        issueKey: raw.key,
        blockerAccountId,
        blockerTeamId: team.teamId,
        blockerTeamName: team.teamName,
        detectedAt: ctx.boundIso,
      }
      externalBlockerTeamId = team.teamId
      externalBlockerAccountId = blockerAccountId
    }
  }

  let injector: InjectorRecord | null = null
  if (!planned) {
    const injectorAccountId =
      sprintChange?.authorAccountId ?? fields.reporter?.accountId ?? null
    if (injectorAccountId !== null) {
      const team = await ctx.attribute(injectorAccountId)
      injector = {
        issueKey: raw.key,
        injectorAccountId,
        injectorTeamId: team.teamId,
        injectorTeamName: team.teamName,
        addedAt,
      }
    }
  }

  const detail: StoredIssueDetail = {
    key: raw.key,
    summary: fields.summary ?? '',
    assigneeAccountId,
    resolverAccountId:
      completion === null ? null : completion.authorAccountId ?? assigneeAccountId,
    statusHistory: statusHistoryOf(changelog),
    linkedIssues: (fields.issuelinks ?? []).flatMap((link) => {
      if (link.inwardIssue != null) {
        return [{ key: link.inwardIssue.key, type: link.type?.name ?? '', direction: 'inward' }]
      }
      if (link.outwardIssue != null) {
        return [{ key: link.outwardIssue.key, type: link.type?.name ?? '', direction: 'outward' }]
      }
      return []
    }),
    commentCount: fields.comment?.total ?? 0,
    addedAt,
    completedAt: completion?.timestamp ?? null,
    carriedFromSprintId: null,
    externalBlockerTeamId,
    externalBlockerAccountId,
    labels: fields.labels ?? [],
    components: (fields.components ?? []).flatMap((c) => (c.name === undefined ? [] : [c.name])),
  }

  return { detail, planned, carriedOver, blocker, injector }
}

/** Persist a built snapshot + minimal issue-index pointers (§3.1 Step 7). */
export async function persistSnapshot(
  storage: ForgeStorage,
  snapshot: SprintSnapshot,
): Promise<void> {
  await storage.setSnapshot(snapshot.teamId, snapshot.sprintId, snapshot)
  for (const issue of snapshot.issues) {
    await storage.setIssueIndex(issue.key, {
      patternIds: [],
      teamId: snapshot.teamId,
      entries: [],
    })
  }
}
