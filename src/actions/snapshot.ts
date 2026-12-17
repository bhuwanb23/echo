import { z } from 'zod'

import { detectPatterns } from '../engine/patternDetector.js'
import { buildSnapshot, persistSnapshot } from '../engine/snapshotBuilder.js'
import { SprintSnapshotSchema } from '../types/index.js'
import type { HandlerEvent } from '../types/index.js'
import { log } from '../utils/logger.js'

import {
  bestEffortRebuildResolverIndex,
  enrichIssueIndex,
  enumerateTeamSnapshots,
  loadConfigOrDefault,
  parsePayload,
  registerTeam,
  resolveDeps,
  resolveTeamName,
} from './shared.js'
import type { ActionDeps } from './shared.js'

/** Action 1 (§4.2): capture + persist one sprint snapshot, then refresh
 * derived state (patterns for the team, org resolver index) best-effort. */

export const SnapshotSprintInputSchema = z.object({
  boardId: z.number().int().nonnegative(),
  sprintId: z.number().int().nonnegative(),
  teamId: z.string().min(1),
})
export type SnapshotSprintInput = z.infer<typeof SnapshotSprintInputSchema>

export const SnapshotSprintOutputSchema = z.object({
  success: z.literal(true),
  snapshot: SprintSnapshotSchema,
})
export type SnapshotSprintOutput = z.infer<typeof SnapshotSprintOutputSchema>

export function createSnapshotSprintHandler(depsInput?: Partial<ActionDeps>) {
  const deps = resolveDeps(depsInput)
  return async (event: HandlerEvent): Promise<SnapshotSprintOutput> => {
    const input = parsePayload(SnapshotSprintInputSchema, event)
    const config = await loadConfigOrDefault(deps.storage, input.teamId, input.boardId)
    const teamName = await resolveTeamName(deps, input.teamId, input.boardId, config)
    const snapshot = await buildSnapshot(
      {
        teamId: input.teamId,
        teamName,
        boardId: input.boardId,
        sprintId: input.sprintId,
        config,
      },
      deps.transport,
    )
    await persistSnapshot(deps.storage, snapshot)
    await registerTeam(deps.storage, input.teamId, teamName)

    // Refresh latest patterns over the team's window (best-effort: the
    // snapshot itself is already persisted and returned either way).
    try {
      const window = await enumerateTeamSnapshots(deps, input.teamId, input.boardId, {
        limit: config.sprintLookback,
        includeSprintId: snapshot.sprintId,
      })
      const retroActions = await deps.storage.getRetroActions(input.teamId) ?? []
      const patterns = detectPatterns(window, config, retroActions, deps.nowIso())
      await deps.storage.setLatestPatterns(input.teamId, patterns)
      await deps.storage.setPatternHistory(input.teamId, snapshot.sprintId, patterns)
      // Phase 6: issue-panel linkage from structural lists (best-effort).
      await enrichIssueIndex(deps.storage, snapshot, patterns, config)
    } catch (err) {
      log('warn', 'pattern detection refresh failed; continuing', {
        teamId: input.teamId,
        error: err instanceof Error ? err.message : String(err),
      })
    }

    await bestEffortRebuildResolverIndex(deps)

    return SnapshotSprintOutputSchema.parse({ success: true, snapshot })
  }
}

export const snapshotSprint = createSnapshotSprintHandler()
