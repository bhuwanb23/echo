import { z } from 'zod'

import { buildDemoResolverIndex, buildDemoTeams } from '../demo/seedData.js'
import { computeTeamHealth } from '../engine/healthScore.js'
import { detectPatterns } from '../engine/patternDetector.js'
import type { HandlerEvent } from '../types/index.js'

import { enrichIssueIndex, parsePayload, registerTeam, resolveDeps } from './shared.js'
import type { ActionDeps } from './shared.js'

/**
 * Action 10 (§4.2) + Phase 7 seeder: pre-populates Forge Storage with
 * deterministic synthetic demo data (3 teams × 8 sprints). Writes go through
 * the production storage wrapper only — this handler never touches the Jira
 * transport, so seeding is reproducible offline in seconds. Patterns are
 * produced by the real detector over the synthetic snapshots; the org
 * resolver index is hand-authored (see src/demo/seedData.ts).
 * Re-seeding overwrites the same keys idempotently; other teams' data is
 * left untouched.
 */

export const SeedDemoDataInputSchema = z.object({
  confirm: z.boolean(),
})
export type SeedDemoDataInput = z.infer<typeof SeedDemoDataInputSchema>

export const SeedDemoDataOutputSchema = z.object({
  success: z.boolean(),
  teamsSeeded: z.number().int().nonnegative(),
  sprintsSeeded: z.number().int().nonnegative(),
  patternsGenerated: z.number().int().nonnegative(),
})
export type SeedDemoDataOutput = z.infer<typeof SeedDemoDataOutputSchema>

export function createSeedDemoDataHandler(depsInput?: Partial<ActionDeps>) {
  const deps = resolveDeps(depsInput)
  return async (event: HandlerEvent): Promise<SeedDemoDataOutput> => {
    const input = parsePayload(SeedDemoDataInputSchema, event)
    if (!input.confirm) {
      return SeedDemoDataOutputSchema.parse({
        success: false,
        teamsSeeded: 0,
        sprintsSeeded: 0,
        patternsGenerated: 0,
      })
    }

    const nowIso = deps.nowIso()
    const teams = buildDemoTeams()
    let sprintsSeeded = 0
    let patternsGenerated = 0

    for (const team of teams) {
      const { config } = team
      await deps.storage.setConfig(config.teamId, config)
      await registerTeam(deps.storage, config.teamId, team.teamName)
      for (const snapshot of team.snapshots) {
        await deps.storage.setSnapshot(config.teamId, snapshot.sprintId, snapshot)
        sprintsSeeded++
      }
      if (team.retroActions.length > 0) {
        await deps.storage.setRetroActions(config.teamId, team.retroActions)
      }

      // Pattern history from per-sprint detector prefixes; latest = full run.
      let latestPatterns: ReturnType<typeof detectPatterns> = []
      for (let i = 0; i < team.snapshots.length; i++) {
        const prefix = team.snapshots.slice(0, i + 1)
        const patterns = detectPatterns(prefix, config, team.retroActions, nowIso)
        const current = team.snapshots[i]
        if (current !== undefined) {
          await deps.storage.setPatternHistory(config.teamId, current.sprintId, patterns)
          await enrichIssueIndex(deps.storage, current, patterns, config)
        }
        latestPatterns = patterns
      }
      await deps.storage.setLatestPatterns(config.teamId, latestPatterns)
      patternsGenerated += latestPatterns.length

      await deps.storage.setLatestHealth(
        config.teamId,
        computeTeamHealth(config.teamId, latestPatterns, nowIso),
      )
    }

    await deps.storage.setResolverIndex(buildDemoResolverIndex())

    return SeedDemoDataOutputSchema.parse({
      success: true,
      teamsSeeded: teams.length,
      sprintsSeeded,
      patternsGenerated,
    })
  }
}

export const seedDemoData = createSeedDemoDataHandler()
