import { z } from 'zod'

/** Phase 1 canonical shape, plus retained managerName for escalation display. */
export const ResolverRecordSchema = z.object({
  accountId: z.string().min(1),
  displayName: z.string(),
  teamId: z.string(),
  teamName: z.string(),
  managerId: z.string().nullable(),
  managerName: z.string().nullable(),
  resolvedIssueKeys: z.array(z.string()),
  avgResolutionDays: z.number().nonnegative(),
  topLabels: z.array(z.string()),
  topComponents: z.array(z.string()),
  lastResolvedAt: z.iso.datetime(),
})
export type ResolverRecord = z.infer<typeof ResolverRecordSchema>

/** Org resolver index value: Record keyed by accountId (Phase 1 §1.2). */
export const ResolverIndexSchema = z.record(z.string(), ResolverRecordSchema)
export type ResolverIndex = z.infer<typeof ResolverIndexSchema>
