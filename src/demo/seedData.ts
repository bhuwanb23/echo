import { createDefaultTeamConfig } from '../types/config.js'
import type {
  BlockerRecord,
  InjectorRecord,
  IssueDetail,
  RetroAction,
  ResolverIndex,
  SprintSnapshot,
  TeamConfig,
} from '../types/index.js'

/**
 * Deterministic demo data builders (Phase 7 §7.1–7.3). Pure functions, no
 * I/O, no randomness, no API calls: three teams × eight sprints of synthetic
 * snapshots tuned so the real pattern detector fires all 8 patterns on
 * Horizon Squad. Fixed anchor calendar: Sprint 38–45, Sprint 45 ends
 * 2026-12-15T09:00:00Z, 14-day sprints.
 */

export const DEMO_SPRINT_COUNT = 8
const FIRST_SPRINT_NUMBER = 38
const SPRINT_MS = 14 * 24 * 60 * 60 * 1000
const SPRINT_45_END_MS = Date.parse('2026-12-15T09:00:00.000Z')

const iso = (ms: number): string => new Date(ms).toISOString()
const sprintIdOf = (index: number): string => String(FIRST_SPRINT_NUMBER + index)
const sprintNameOf = (index: number): string => `Sprint ${FIRST_SPRINT_NUMBER + index}`

function sprintWindow(index: number): { startDate: string; endDate: string; startMs: number; endMs: number } {
  const endMs = SPRINT_45_END_MS - (DEMO_SPRINT_COUNT - 1 - index) * SPRINT_MS
  const startMs = endMs - SPRINT_MS
  return { startDate: iso(startMs), endDate: iso(endMs), startMs, endMs }
}

const LABEL_POOL: readonly (readonly string[])[] = [
  ['backend'],
  ['frontend'],
  ['payments', 'integration'],
  ['api'],
  ['mobile'],
  ['backend', 'api'],
]
const COMPONENT_POOL: readonly (readonly string[])[] = [
  ['API'],
  ['Web'],
  ['Payments API'],
  ['Mobile App'],
]
const SUMMARY_POOL: readonly string[] = [
  'Implement checkout retry handling',
  'Fix pagination on the board query',
  'Add audit logging to the sync job',
  'Refactor the notification dispatcher',
  'Ship the new onboarding checklist',
  'Harden session token refresh',
  'Build the usage reporting export',
  'Debug flaky integration tests',
]

interface IssueSeed {
  key: string
  poolIndex: number
  addedAt: string
  completedAt: string | null
  resolverAccountId: string | null
  externalBlockerTeamId: string | null
  externalBlockerAccountId: string | null
  carriedFromSprintId: string | null
}

function makeIssue(seed: IssueSeed): IssueDetail {
  const labels = LABEL_POOL[seed.poolIndex % LABEL_POOL.length] ?? []
  const components = COMPONENT_POOL[seed.poolIndex % COMPONENT_POOL.length] ?? []
  return {
    key: seed.key,
    summary: SUMMARY_POOL[seed.poolIndex % SUMMARY_POOL.length] ?? 'Synthetic issue',
    assigneeAccountId: `user-${(seed.poolIndex % 5) + 1}`,
    resolverAccountId: seed.resolverAccountId,
    statusHistory:
      seed.completedAt !== null
        ? [{ status: 'Done', timestamp: seed.completedAt }]
        : [{ status: 'In Progress', timestamp: seed.addedAt }],
    linkedIssues: [],
    commentCount: seed.poolIndex % 4,
    addedAt: seed.addedAt,
    completedAt: seed.completedAt,
    carriedFromSprintId: seed.carriedFromSprintId,
    externalBlockerTeamId: seed.externalBlockerTeamId,
    externalBlockerAccountId: seed.externalBlockerAccountId,
    labels: [...labels],
    components: [...components],
  }
}

interface AssembleArgs {
  teamId: string
  teamName: string
  boardId: number
  index: number
  plannedIssueKeys: string[]
  completedIssueKeys: string[]
  carriedOverIssueKeys: string[]
  injectedIssueKeys: string[]
  issues: IssueDetail[]
  externalBlockers: BlockerRecord[]
  injectors: InjectorRecord[]
  completionRate: number
}

function assembleSnapshot(args: AssembleArgs): SprintSnapshot {
  const { startMs, endMs, startDate, endDate } = sprintWindow(args.index)
  const span = endMs - startMs
  const earlyEnd = startMs + span / 3
  const lateStart = endMs - span * 0.2
  let earlyCount = 0
  let middleCount = 0
  let lateCount = 0
  for (const issue of args.issues) {
    if (issue.completedAt === null) continue
    const ts = Date.parse(issue.completedAt)
    if (ts < earlyEnd) earlyCount++
    else if (ts >= lateStart) lateCount++
    else middleCount++
  }
  const completedTotal = earlyCount + middleCount + lateCount
  return {
    sprintId: sprintIdOf(args.index),
    sprintName: sprintNameOf(args.index),
    teamId: args.teamId,
    teamName: args.teamName,
    boardId: args.boardId,
    startDate,
    endDate,
    completedAt: endDate,
    plannedIssueKeys: args.plannedIssueKeys,
    completedIssueKeys: args.completedIssueKeys,
    carriedOverIssueKeys: args.carriedOverIssueKeys,
    injectedIssueKeys: args.injectedIssueKeys,
    issues: args.issues,
    velocity: args.completedIssueKeys.length,
    completionRate: args.completionRate,
    externalBlockers: args.externalBlockers,
    injectors: args.injectors,
    completionTiming: {
      earlyCount,
      middleCount,
      lateCount,
      latePercentage: completedTotal === 0 ? 0 : lateCount / completedTotal,
    },
    distinctExternalBlockerTeamCount: new Set(
      args.externalBlockers.map((record) => record.blockerTeamId),
    ).size,
  }
}

const blockerRecord = (
  issueKey: string,
  blockerAccountId: string,
  blockerTeamId: string,
  blockerTeamName: string,
  detectedAt: string,
): BlockerRecord => ({
  issueKey,
  blockerAccountId,
  blockerTeamId,
  blockerTeamName,
  detectedAt,
})

/** Horizon scenario tuning (see phase plan §1): Auth blocks 6/8, Alex injects 6/8. */
const HORIZON_RATES = [0.88, 0.85, 0.82, 0.78, 0.75, 0.71, 0.68, 0.64]
const AUTH_BLOCK_SPRINTS: ReadonlySet<number> = new Set([0, 1, 3, 4, 6, 7])
const ALEX_INJECT_SPRINTS: ReadonlySet<number> = new Set([0, 1, 2, 4, 5, 7])
const LATE_SPRINTS: ReadonlySet<number> = new Set([3, 4, 5, 6])
const CARRY_SPRINTS: ReadonlySet<number> = new Set([3, 4, 5, 6, 7])
const CARRY_ISSUE_KEY = 'PROJ-142'

function buildHorizonSprints(): SprintSnapshot[] {
  let seq = 101
  const snapshots: SprintSnapshot[] = []

  for (let i = 0; i < DEMO_SPRINT_COUNT; i++) {
    const { startMs, endMs } = sprintWindow(i)
    const rate = HORIZON_RATES[i] ?? 0
    const plannedCount = 25
    const targetCompleted = Math.round(plannedCount * rate)

    const planned: string[] = []
    for (let n = 0; n < plannedCount; n++) {
      planned.push(CARRY_SPRINTS.has(i) && n === plannedCount - 1 ? CARRY_ISSUE_KEY : `HORIZ-${seq++}`)
    }
    const completable = planned.filter((key) => key !== CARRY_ISSUE_KEY)
    const completed = completable.slice(0, targetCompleted)
    const carried = planned.filter((key) => !completed.includes(key))

    const authBlocked = AUTH_BLOCK_SPRINTS.has(i)
    const blockedKey = authBlocked ? (completed[0] ?? null) : null
    const isLateSprint = LATE_SPRINTS.has(i)
    const lateThresholdCount = Math.ceil(completed.length * 0.65)

    const issues: IssueDetail[] = []
    planned.forEach((key, position) => {
      const doneIndex = completed.indexOf(key)
      const isDone = doneIndex >= 0
      const isBlocked = key === blockedKey
      let completedAt: string | null = null
      if (isDone) {
        completedAt = isLateSprint
          ? doneIndex < lateThresholdCount
            ? iso(endMs - (1 + (doneIndex % 2)) * 86_400_000)
            : iso(startMs + 2 * 86_400_000)
          : iso(startMs + (2 + (doneIndex % 4)) * 86_400_000)
      }
      issues.push(
        makeIssue({
          key,
          poolIndex: seq + position,
          addedAt: iso(startMs - 2 * 86_400_000),
          completedAt,
          resolverAccountId: isBlocked ? 'dana-001' : isDone ? `horizon-dev-${(doneIndex % 4) + 1}` : null,
          externalBlockerTeamId: isBlocked ? 'auth' : null,
          externalBlockerAccountId: isBlocked ? 'dana-001' : null,
          carriedFromSprintId:
            key === CARRY_ISSUE_KEY && i > 3 ? sprintIdOf(i - 1) : null,
        }),
      )
    })

    const injectedKeys: string[] = []
    const injectors: InjectorRecord[] = []
    if (ALEX_INJECT_SPRINTS.has(i)) {
      for (let n = 0; n < 2; n++) {
        const key = `HORIZ-${seq++}`
        injectedKeys.push(key)
        const addedAt = iso(startMs + 3 * 86_400_000)
        issues.push(
          makeIssue({
            key,
            poolIndex: seq + n,
            addedAt,
            completedAt: null,
            resolverAccountId: null,
            externalBlockerTeamId: null,
            externalBlockerAccountId: null,
            carriedFromSprintId: null,
          }),
        )
        injectors.push({
          issueKey: key,
          injectorAccountId: 'alex-001',
          injectorTeamId: 'product',
          injectorTeamName: 'Product',
          addedAt,
        })
      }
    }

    const detectedAt = iso(startMs + 5 * 86_400_000)
    const externalBlockers: BlockerRecord[] = []
    if (authBlocked) {
      externalBlockers.push(
        blockerRecord(`AUTH-${201 + i * 2}`, 'dana-001', 'auth', 'Auth Squad', detectedAt),
      )
    }
    if (i === 4) {
      externalBlockers.push(
        blockerRecord('PAY-901', 'omar-001', 'payments', 'Payments Team', detectedAt),
        blockerRecord('PLAT-901', 'max-001', 'platform', 'Platform Team', detectedAt),
        blockerRecord('DEV-901', 'kim-001', 'devops', 'DevOps Team', detectedAt),
      )
    }
    if (i === 6) {
      externalBlockers.push(
        blockerRecord('PAY-902', 'omar-001', 'payments', 'Payments Team', detectedAt),
        blockerRecord('DEV-902', 'kim-001', 'devops', 'DevOps Team', detectedAt),
      )
    }

    snapshots.push(
      assembleSnapshot({
        teamId: 'horizon',
        teamName: 'Horizon Squad',
        boardId: 101,
        index: i,
        plannedIssueKeys: planned,
        completedIssueKeys: completed,
        carriedOverIssueKeys: carried,
        injectedIssueKeys: injectedKeys,
        issues,
        externalBlockers,
        injectors,
        completionRate: rate,
      }),
    )
  }
  return snapshots
}

const AUTH_COMPLETED = [12, 12, 11, 12, 11, 12, 11, 12]
const FALCON_COMPLETED = [13, 14, 13, 14, 13, 14, 14, 13]

interface GenericTeamArgs {
  teamId: string
  teamName: string
  boardId: number
  keyPrefix: string
  firstSeq: number
  completedCounts: readonly number[]
  /** Sprint indexes where one completed issue is Payments-blocked, resolved by `blockedResolver`. */
  blockedSprints: ReadonlySet<number>
  blockedResolver: string | null
  /** Sprint indexes where `specialResolver` resolves one labelled payments issue. */
  specialResolver: { accountId: string; sprints: ReadonlySet<number> } | null
}

function buildGenericSprints(args: GenericTeamArgs): SprintSnapshot[] {
  let seq = args.firstSeq
  const snapshots: SprintSnapshot[] = []

  for (let i = 0; i < DEMO_SPRINT_COUNT; i++) {
    const { startMs } = sprintWindow(i)
    const plannedCount = 15
    const planned: string[] = []
    for (let n = 0; n < plannedCount; n++) planned.push(`${args.keyPrefix}-${seq++}`)
    const completedCount = args.completedCounts[i] ?? plannedCount
    const completed = planned.slice(0, completedCount)
    const carried = planned.slice(completedCount)
    const blockedKey = args.blockedSprints.has(i) ? (completed[0] ?? null) : null
    const specialKey =
      args.specialResolver !== null && args.specialResolver.sprints.has(i)
        ? (completed[1] ?? null)
        : null

    const issues = planned.map((key, position) => {
      const doneIndex = completed.indexOf(key)
      const isDone = doneIndex >= 0
      const issue = makeIssue({
        key,
        poolIndex: seq + position,
        addedAt: iso(startMs - 2 * 86_400_000),
        completedAt: isDone ? iso(startMs + (3 + (doneIndex % 3)) * 86_400_000) : null,
        resolverAccountId:
          key === blockedKey
            ? args.blockedResolver
            : key === specialKey && args.specialResolver !== null
              ? args.specialResolver.accountId
              : isDone
                ? `${args.teamId}-dev-${(doneIndex % 4) + 1}`
                : null,
        externalBlockerTeamId: key === blockedKey ? 'payments' : null,
        externalBlockerAccountId: key === blockedKey ? 'ravi-001' : null,
        carriedFromSprintId: null,
      })
      if (key === specialKey) {
        issue.labels = ['payments', 'integration']
        issue.components = ['Payments API']
      }
      return issue
    })

    const externalBlockers: BlockerRecord[] =
      blockedKey !== null
        ? [
            blockerRecord(
              `PAY-80${i}`,
              'ravi-001',
              'payments',
              'Payments Team',
              iso(startMs + 5 * 86_400_000),
            ),
          ]
        : []

    snapshots.push(
      assembleSnapshot({
        teamId: args.teamId,
        teamName: args.teamName,
        boardId: args.boardId,
        index: i,
        plannedIssueKeys: planned,
        completedIssueKeys: completed,
        carriedOverIssueKeys: carried,
        injectedIssueKeys: [],
        issues,
        externalBlockers,
        injectors: [],
        completionRate: completed.length / planned.length,
      }),
    )
  }
  return snapshots
}

export interface DemoTeamSeed {
  config: TeamConfig
  teamName: string
  snapshots: SprintSnapshot[]
  retroActions: RetroAction[]
}

function horizonRetroAction(): RetroAction {
  const { endMs } = sprintWindow(5)
  return {
    sprintId: sprintIdOf(5),
    patternId: 'recurring-external-blocker',
    actionText: 'Escalate Auth blocks at sprint planning — agreed at Sprint 43 retro',
    createdAt: iso(endMs),
    resolvedAt: null,
    linkedPageId: null,
    ownerAccountId: 'sm-001',
  }
}

/** All demo teams with configs, snapshots, and retro actions (deterministic). */
export function buildDemoTeams(): DemoTeamSeed[] {
  const horizonConfig: TeamConfig = {
    ...createDefaultTeamConfig('horizon', 101),
    scrumMasterAccountId: 'sm-001',
  }
  const authConfig: TeamConfig = {
    ...createDefaultTeamConfig('auth', 102),
    scrumMasterAccountId: 'sm-002',
  }
  const falconConfig: TeamConfig = {
    ...createDefaultTeamConfig('falcon', 103),
    scrumMasterAccountId: 'sm-003',
  }

  return [
    {
      config: horizonConfig,
      teamName: 'Horizon Squad',
      snapshots: buildHorizonSprints(),
      retroActions: [horizonRetroAction()],
    },
    {
      config: authConfig,
      teamName: 'Auth Squad',
      snapshots: buildGenericSprints({
        teamId: 'auth',
        teamName: 'Auth Squad',
        boardId: 102,
        keyPrefix: 'AUTH',
        firstSeq: 201,
        completedCounts: AUTH_COMPLETED,
        blockedSprints: new Set([0, 1, 3, 4, 5, 6, 7]),
        blockedResolver: 'dana-001',
        specialResolver: null,
      }),
      retroActions: [],
    },
    {
      config: falconConfig,
      teamName: 'Falcon Squad',
      snapshots: buildGenericSprints({
        teamId: 'falcon',
        teamName: 'Falcon Squad',
        boardId: 103,
        keyPrefix: 'FALC',
        firstSeq: 301,
        completedCounts: FALCON_COMPLETED,
        blockedSprints: new Set(),
        blockedResolver: null,
        specialResolver: { accountId: 'ravi-001', sprints: new Set([5, 6, 7]) },
      }),
      retroActions: [],
    },
  ]
}

const SPRINT_45_END = iso(SPRINT_45_END_MS)
const OLD_RESOLVED = iso(SPRINT_45_END_MS - 90 * 86_400_000)

/**
 * Hand-authored org resolver index (10 records). Ravi Sharma (falcon) is
 * tuned to top Payments queries: payments+integration labels, Payments API
 * component, fastest average, most recent resolution. Deterministic — the
 * production builder would need Graph enrichment, which the seeder must not
 * call (§7.1: no API hits).
 */
export function buildDemoResolverIndex(): ResolverIndex {
  const record = (
    accountId: string,
    displayName: string,
    teamId: string,
    teamName: string,
    resolvedIssueKeys: string[],
    avgResolutionDays: number,
    topLabels: string[],
    topComponents: string[],
    lastResolvedAt: string,
  ): ResolverIndex[string] => ({
    accountId,
    displayName,
    teamId,
    teamName,
    managerId: null,
    managerName: null,
    resolvedIssueKeys,
    avgResolutionDays,
    topLabels,
    topComponents,
    lastResolvedAt,
  })

  const records = [
    record('ravi-001', 'Ravi Sharma', 'falcon', 'Falcon Squad', ['FALC-315', 'FALC-328', 'FALC-340'], 1.2, ['payments', 'integration'], ['Payments API'], SPRINT_45_END),
    record('dana-001', 'Dana Reyes', 'auth', 'Auth Squad', ['AUTH-212', 'AUTH-224', 'AUTH-231', 'AUTH-240', 'AUTH-247', 'AUTH-255'], 2.8, ['auth', 'backend'], ['API', 'Auth Service'], SPRINT_45_END),
    record('priya-001', 'Priya Nair', 'falcon', 'Falcon Squad', ['FALC-302', 'FALC-318'], 2.4, ['frontend', 'mobile'], ['Web', 'Mobile App'], iso(SPRINT_45_END_MS - 20 * 86_400_000)),
    record('omar-001', 'Omar Haddad', 'payments', 'Payments Team', ['PAY-901', 'PAY-902'], 2.9, ['payments', 'billing'], ['Billing'], iso(SPRINT_45_END_MS - 45 * 86_400_000)),
    record('sam-001', 'Sam Okafor', 'auth', 'Auth Squad', ['AUTH-205', 'AUTH-219', 'AUTH-236'], 3.4, ['backend', 'auth'], ['Auth Service'], iso(SPRINT_45_END_MS - 30 * 86_400_000)),
    record('max-001', 'Max Weber', 'platform', 'Platform Team', ['PLAT-901'], 3.9, ['platform', 'infra'], ['CI'], iso(SPRINT_45_END_MS - 60 * 86_400_000)),
    record('lee-001', 'Lee Park', 'product', 'Product Team', ['PROD-11', 'PROD-14'], 4.2, ['docs', 'planning'], ['Web'], OLD_RESOLVED),
    record('kim-001', 'Kim Sato', 'devops', 'DevOps Team', ['DEV-901'], 5.1, ['devops', 'infra'], ['CI'], OLD_RESOLVED),
    record('alex-001', 'Alex Chen', 'product', 'Product Team', ['PROD-3', 'PROD-7'], 8.9, ['planning'], [], OLD_RESOLVED),
    record('zoe-001', 'Zoe Brooks', 'falcon', 'Falcon Squad', ['FALC-308'], 2.6, ['mobile', 'frontend'], ['Mobile App'], iso(SPRINT_45_END_MS - 35 * 86_400_000)),
  ]

  const index: ResolverIndex = {}
  for (const entry of records) index[entry.accountId] = entry
  return index
}
