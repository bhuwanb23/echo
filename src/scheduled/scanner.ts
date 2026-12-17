import { createSnapshotSprintHandler } from '../actions/snapshot.js'
import { enumerateTeamSnapshots, resolveDeps, sortPatterns } from '../actions/shared.js'
import type { ActionDeps } from '../actions/shared.js'
import { createGetTeamHealthHandler } from '../actions/teamHealth.js'
import { listSprints } from '../api/jiraAgile.js'
import type { Sprint } from '../api/jiraAgile.js'
import { forecastSprintCompletion } from '../engine/forecast.js'
import { NotificationRecordSchema } from '../types/index.js'
import type {
  DetectedPattern,
  HandlerEvent,
  HealthScore,
  NotificationRecord,
  SprintForecast,
  TeamConfig,
} from '../types/index.js'
import { log } from '../utils/logger.js'

/**
 * Hourly sprint scanner (§5.1/§5.2). Enumerates teams from the registry
 * (storage has no key scan), finds each board's most recently closed sprint,
 * and — when it closed within the last 25h and has no snapshot yet — runs
 * the Phase 4 pipeline in-process (snapshot + patterns + resolver index,
 * then health), finishing with the proactive RESPOND notification (step j,
 * stubbed: Forge has no backend send mechanism — see buildRespondNotification).
 */

/** 25h window in ms: 24h look-back + 1h slack for slow runs (§5.2). */
export const SCANNER_WINDOW_MS = 86_400_000 + 3_600_000

/** Delay between team processing loops (rate-limit protection, §5.1). */
export const TEAM_DELAY_MS = 500

export interface ScannerResult {
  teamsScanned: number
  teamsSkipped: number
  snapshotsCreated: number
  notificationsSent: number
  message: string
}

export interface ScannerDeps extends ActionDeps {
  sleep: (ms: number) => Promise<void>
}

export function resolveScannerDeps(partial?: Partial<ScannerDeps>): ScannerDeps {
  return {
    ...resolveDeps(partial),
    sleep:
      partial?.sleep ??
      ((ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))),
  }
}

/**
 * The most recently closed sprint, iff it completed within the 25h window
 * ending at `nowMs`. Sprints with missing/unparseable `completeDate` are
 * ignored. Pure — unit-tested directly.
 */
export function latestClosedSprintWithinWindow(
  sprints: readonly Sprint[],
  nowMs: number,
): Sprint | null {
  let latest: Sprint | null = null
  let latestTs = Number.NEGATIVE_INFINITY
  for (const sprint of sprints) {
    if (sprint.completeDate === null || sprint.completeDate === undefined) continue
    const ts = Date.parse(sprint.completeDate)
    if (!Number.isFinite(ts)) continue
    if (ts > latestTs) {
      latest = sprint
      latestTs = ts
    }
  }
  if (latest === null) return null
  return latestTs > nowMs - SCANNER_WINDOW_MS ? latest : null
}

export interface RespondNotificationArgs {
  config: TeamConfig
  sprintId: string
  patterns: readonly DetectedPattern[]
  forecast: SprintForecast
  health: HealthScore
  nowIso: string
}

/**
 * Compose the step-j RESPOND payload from the post-snapshot state. Returns
 * null when the team has no Scrum Master configured (nothing to address).
 * Delivery is stubbed: the record is logged + persisted by the caller —
 * verified against live Forge docs (Dec 2026): scheduled functions run with
 * no user principal and `rovo.open` is a UI-bridge API requiring a live
 * session, so there is no backend channel to send through yet.
 */
export function buildRespondNotification(
  args: RespondNotificationArgs,
): NotificationRecord | null {
  const recipient = args.config.scrumMasterAccountId
  if (recipient === null) return null
  const active = sortPatterns(args.patterns.filter((pattern) => pattern.active))
  const patternSummary =
    active.length === 0
      ? 'no active patterns'
      : active.map((pattern) => `${pattern.title} (${pattern.severity})`).join('; ')
  const message =
    `ECHO: sprint ${args.sprintId} closed for ${args.config.teamId}. ` +
    `Health ${args.health.score}/100. Active patterns: ${patternSummary}. ` +
    `Forecast: ${Math.round(args.forecast.predictedCompletionRate)}% completion ` +
    `(${args.forecast.confidence} confidence).`
  return NotificationRecordSchema.parse({
    teamId: args.config.teamId,
    recipientAccountId: recipient,
    sprintId: args.sprintId,
    createdAt: args.nowIso,
    healthScore: args.health.score,
    predictedCompletionRate: args.forecast.predictedCompletionRate,
    activePatterns: active.map((pattern) => ({
      patternId: pattern.patternId,
      severity: pattern.severity,
      trend: pattern.trend,
    })),
    message,
  })
}

export function createScannerHandler(depsInput?: Partial<ScannerDeps>) {
  const deps = resolveScannerDeps(depsInput)
  const runSnapshot = createSnapshotSprintHandler(deps)
  const runHealth = createGetTeamHealthHandler(deps)

  return async (_event: HandlerEvent): Promise<ScannerResult> => {
    const registry = (await deps.storage.getTeamRegistry()) ?? []
    let teamsSkipped = 0
    let snapshotsCreated = 0
    let notificationsSent = 0
    let patternsDetected = 0

    if (registry.length === 0) {
      log('info', 'sprint scanner: no registered teams; exiting')
    }

    for (const [index, entry] of registry.entries()) {
      if (index > 0) await deps.sleep(TEAM_DELAY_MS)
      const teamId = entry.teamId
      try {
        const config = await deps.storage.getConfig(teamId)
        if (config === null) {
          teamsSkipped++
          log('debug', 'sprint scanner: no config for registered team; skipping', { teamId })
          continue
        }
        if (!config.enabled) {
          teamsSkipped++
          log('debug', 'sprint scanner: team disabled; skipping', { teamId })
          continue
        }

        const nowIso = deps.nowIso()
        const closed = await listSprints(config.boardId, { state: 'closed' }, deps.transport)
        const sprint = latestClosedSprintWithinWindow(closed, Date.parse(nowIso))
        if (sprint === null) {
          teamsSkipped++
          continue
        }

        const sprintId = String(sprint.id)
        const existing = await deps.storage.getSnapshot(teamId, sprintId)
        if (existing !== null) {
          teamsSkipped++
          log('debug', 'sprint scanner: snapshot already exists; skipping', {
            teamId,
            sprintId,
          })
          continue
        }

        await runSnapshot({ payload: { boardId: config.boardId, sprintId: sprint.id, teamId } })
        snapshotsCreated++
        patternsDetected += (
          (await deps.storage.getLatestPatterns(teamId)) ?? []
        ).filter((pattern) => pattern.active).length
        const health = await runHealth({ payload: { teamId } })

        // Step j — proactive RESPOND notification (best-effort stub; see
        // buildRespondNotification). Never fails the scan.
        try {
          const patterns = (await deps.storage.getLatestPatterns(teamId)) ?? []
          const snapshots = await enumerateTeamSnapshots(deps, teamId, config.boardId)
          const forecast = forecastSprintCompletion(snapshots, patterns, nowIso)
          const record = buildRespondNotification({
            config,
            sprintId,
            patterns,
            forecast,
            health: health.healthScore,
            nowIso,
          })
          if (record === null) {
            log('info', 'sprint scanner: no Scrum Master configured; notification skipped', {
              teamId,
              sprintId,
            })
          } else {
            log('info', 'echo.proactive.respond', { ...record })
            await deps.storage.setLatestNotification(teamId, record)
            notificationsSent++
          }
        } catch (err) {
          log('warn', 'sprint scanner: notification step failed; continuing', {
            teamId,
            sprintId,
            error: err instanceof Error ? err.message : String(err),
          })
        }
      } catch (err) {
        teamsSkipped++
        log('error', 'sprint scanner: team processing failed; continuing', {
          teamId,
          error: err instanceof Error ? err.message : String(err),
        })
      }
    }

    // Phase 6: persist run status for the admin Scanner Status section.
    try {
      await deps.storage.setScannerStatus({
        lastRunAt: deps.nowIso(),
        teamsProcessed: registry.length,
        snapshotsCreated,
        patternsDetected,
      })
    } catch (err) {
      log('warn', 'sprint scanner: failed to persist scanner status', {
        error: err instanceof Error ? err.message : String(err),
      })
    }

    const message =
      `Scanned ${registry.length} registered team(s): ` +
      `${snapshotsCreated} snapshot(s) created, ${notificationsSent} notification(s) ` +
      `sent, ${teamsSkipped} team iteration(s) skipped.`
    log('info', 'sprint scanner: run complete', {
      teamsScanned: registry.length,
      teamsSkipped,
      snapshotsCreated,
      notificationsSent,
    })
    return {
      teamsScanned: registry.length,
      teamsSkipped,
      snapshotsCreated,
      notificationsSent,
      message,
    }
  }
}

export const sprintScanner = createScannerHandler()
