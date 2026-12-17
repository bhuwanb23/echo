import { z } from 'zod'

import type { HandlerEvent } from '../types/index.js'
import {
  healthLatestKey,
  issueIndexKey,
  ORG_RESOLVER_INDEX_KEY,
  ORG_TEAMS_KEY,
  patternsHistoryKey,
  patternsLatestKey,
  retroActionsKey,
  sprintSnapshotKey,
  teamConfigKey,
} from '../storage/keys.js'

import {
  enumerateTeamSnapshots,
  parsePayload,
  resolveDeps,
} from './shared.js'
import type { ActionDeps } from './shared.js'

/**
 * Action 12 (§4.2): confirm-gated deletion. Storage has no key scan, so keys
 * are enumerated from the team registry + each team's config board (sprint
 * ids via Jira) + keys recorded inside stored snapshots. Teams never
 * registered (never configured/snapshotted) are out of reach — documented
 * limitation of the registry approach.
 */

export const ClearDataInputSchema = z
  .object({
    teamId: z.string().min(1).optional(),
    scope: z.enum(['team', 'all']),
    confirm: z.boolean(),
  })
  .refine((value) => value.scope !== 'team' || value.teamId !== undefined, {
    message: 'teamId is required when scope is "team"',
    path: ['teamId'],
  })
export type ClearDataInput = z.infer<typeof ClearDataInputSchema>

export const ClearDataOutputSchema = z.object({
  success: z.boolean(),
  keysCleared: z.number().int().nonnegative(),
})
export type ClearDataOutput = z.infer<typeof ClearDataOutputSchema>

async function teamKeys(deps: ActionDeps, teamId: string): Promise<string[]> {
  const keys = [
    teamConfigKey(teamId),
    retroActionsKey(teamId),
    patternsLatestKey(teamId),
    healthLatestKey(teamId),
  ]
  const config = await deps.storage.getConfig(teamId)
  if (config === null) return keys
  const snapshots = await enumerateTeamSnapshots(deps, teamId, config.boardId, {
    limit: 1000,
  })
  for (const snapshot of snapshots) {
    keys.push(sprintSnapshotKey(teamId, snapshot.sprintId))
    keys.push(patternsHistoryKey(teamId, snapshot.sprintId))
    for (const issue of snapshot.issues) {
      keys.push(issueIndexKey(issue.key))
    }
  }
  return keys
}

export function createClearDataHandler(depsInput?: Partial<ActionDeps>) {
  const deps = resolveDeps(depsInput)
  return async (event: HandlerEvent): Promise<ClearDataOutput> => {
    const input = parsePayload(ClearDataInputSchema, event)
    if (!input.confirm) {
      return ClearDataOutputSchema.parse({ success: false, keysCleared: 0 })
    }

    const keys: string[] = []
    if (input.scope === 'team') {
      // Zod refine above guarantees teamId is present for scope=team.
      if (input.teamId !== undefined) {
        keys.push(...(await teamKeys(deps, input.teamId)))
      }
    } else {
      const registry = await deps.storage.getTeamRegistry() ?? []
      for (const entry of registry) {
        keys.push(...(await teamKeys(deps, entry.teamId)))
      }
      keys.push(ORG_RESOLVER_INDEX_KEY, ORG_TEAMS_KEY)
    }

    let keysCleared = 0
    for (const key of keys) {
      if (await deps.storage.deleteKey(key)) keysCleared += 1
    }
    return ClearDataOutputSchema.parse({ success: true, keysCleared })
  }
}

export const clearData = createClearDataHandler()
