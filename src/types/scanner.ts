import { z } from 'zod'

/**
 * Persisted scanner run status (Phase 5 runner, Phase 6 admin surface).
 * Written at the end of every scanner run, including empty-registry runs.
 */
export const ScannerStatusSchema = z.object({
  lastRunAt: z.iso.datetime(),
  teamsProcessed: z.number().int().nonnegative(),
  snapshotsCreated: z.number().int().nonnegative(),
  patternsDetected: z.number().int().nonnegative(),
})
export type ScannerStatus = z.infer<typeof ScannerStatusSchema>
