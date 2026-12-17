import { z } from 'zod'

export const StatusChangeSchema = z.object({
  status: z.string(),
  timestamp: z.iso.datetime(),
})
export type StatusChange = z.infer<typeof StatusChangeSchema>

export const LinkedIssueSchema = z.object({
  key: z.string(),
  type: z.string(),
  direction: z.string(),
})
export type LinkedIssue = z.infer<typeof LinkedIssueSchema>

export const IssueDetailSchema = z.object({
  key: z.string().min(1),
  summary: z.string(),
  assigneeAccountId: z.string().nullable(),
  resolverAccountId: z.string().nullable(),
  statusHistory: z.array(StatusChangeSchema),
  linkedIssues: z.array(LinkedIssueSchema),
  commentCount: z.number().int().nonnegative(),
  addedAt: z.iso.datetime(),
  completedAt: z.iso.datetime().nullable(),
  carriedFromSprintId: z.string().nullable(),
  externalBlockerTeamId: z.string().nullable(),
  externalBlockerAccountId: z.string().nullable(),
  // Phase 3: captured at snapshot-build time (already fetched from Jira);
  // feeds ResolverRecord topLabels/topComponents (§3.3). Defaults keep
  // pre-Phase-3 fixtures valid.
  labels: z.array(z.string()).default([]),
  components: z.array(z.string()).default([]),
})
export type IssueDetail = z.infer<typeof IssueDetailSchema>

export const BlockerRecordSchema = z.object({
  issueKey: z.string(),
  blockerAccountId: z.string(),
  blockerTeamId: z.string(),
  blockerTeamName: z.string(),
  detectedAt: z.iso.datetime(),
})
export type BlockerRecord = z.infer<typeof BlockerRecordSchema>

export const InjectorRecordSchema = z.object({
  issueKey: z.string(),
  injectorAccountId: z.string(),
  injectorTeamId: z.string(),
  injectorTeamName: z.string(),
  addedAt: z.iso.datetime(),
})
export type InjectorRecord = z.infer<typeof InjectorRecordSchema>

export const CompletionTimingSchema = z.object({
  earlyCount: z.number().int().nonnegative(),
  middleCount: z.number().int().nonnegative(),
  lateCount: z.number().int().nonnegative(),
  latePercentage: z.number().min(0).max(1),
})
export type CompletionTiming = z.infer<typeof CompletionTimingSchema>

/** Phase 1 canonical shape, merged with retained full-scope fields
 * (teamName, completionTiming, distinctExternalBlockerTeamCount). */
export const SprintSnapshotSchema = z.object({
  sprintId: z.string().min(1),
  sprintName: z.string(),
  teamId: z.string().min(1),
  teamName: z.string(),
  boardId: z.number().int().nonnegative(),
  startDate: z.iso.datetime(),
  endDate: z.iso.datetime(),
  completedAt: z.iso.datetime().nullable(),
  plannedIssueKeys: z.array(z.string()),
  completedIssueKeys: z.array(z.string()),
  carriedOverIssueKeys: z.array(z.string()),
  injectedIssueKeys: z.array(z.string()),
  issues: z.array(IssueDetailSchema),
  velocity: z.number().nonnegative(),
  completionRate: z.number().min(0).max(1),
  externalBlockers: z.array(BlockerRecordSchema),
  injectors: z.array(InjectorRecordSchema),
  completionTiming: CompletionTimingSchema,
  distinctExternalBlockerTeamCount: z.number().int().nonnegative(),
})
export type SprintSnapshot = z.infer<typeof SprintSnapshotSchema>
