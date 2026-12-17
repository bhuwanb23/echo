import { z } from 'zod'

/**
 * Team registry (Phase 4). Storage has no key scan, so ECHO tracks the teams
 * it has seen (via `configure` / `snapshotSprint`) under `echo:org:teams`.
 * `teamName` may be '' until the first snapshot derives one.
 */
export const TeamRegistryEntrySchema = z.object({
  teamId: z.string().min(1),
  teamName: z.string(),
})
export type TeamRegistryEntry = z.infer<typeof TeamRegistryEntrySchema>

export const TeamRegistrySchema = z.array(TeamRegistryEntrySchema)
export type TeamRegistry = z.infer<typeof TeamRegistrySchema>
