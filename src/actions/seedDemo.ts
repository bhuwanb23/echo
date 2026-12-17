import { z } from 'zod'

import type { HandlerEvent } from '../types/index.js'

import { parsePayload, resolveDeps } from './shared.js'
import type { ActionDeps } from './shared.js'

/**
 * Action 10 (§4.2): demo seeder entry point.
 * Phase 4 stub: the demo seeder itself lands in Phase 7, so this handler
 * validates the confirmation flag and honestly reports success=false with
 * zero counts rather than pretending data was seeded. Phase 7 replaces the
 * body; the input/output contract stays as specified.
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
    void deps
    if (!input.confirm) {
      return SeedDemoDataOutputSchema.parse({
        success: false,
        teamsSeeded: 0,
        sprintsSeeded: 0,
        patternsGenerated: 0,
      })
    }
    // TODO(Phase 7): run the demo seeder (3 teams × 8 sprints, all patterns).
    return SeedDemoDataOutputSchema.parse({
      success: false,
      teamsSeeded: 0,
      sprintsSeeded: 0,
      patternsGenerated: 0,
    })
  }
}

export const seedDemoData = createSeedDemoDataHandler()
