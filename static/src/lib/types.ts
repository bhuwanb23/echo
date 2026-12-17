import { z } from 'zod'

import { DetectedPatternSchema, PatternSeveritySchema, PatternTypeSchema } from '@/types/pattern.js'
import { HealthScoreSchema, TeamHealthComparisonSchema } from '@/types/health.js'
import { SprintForecastSchema } from '@/types/forecast.js'
import { RetroActionSchema } from '@/types/retro.js'
import { NotificationRecordSchema } from '@/types/notification.js'
import { ScannerStatusSchema } from '@/types/scanner.js'
import { TeamConfigSchema } from '@/types/config.js'
import { ResolverRecordSchema } from '@/types/resolver.js'

/**
 * Frontend boundary schemas for resolver responses (Phase 6). Domain shapes
 * reuse the backend Zod schemas (pure type modules, no Forge runtime deps);
 * responses are parsed at the invoke boundary like every other seam.
 */

export const IssueBadgeSchema = z.object({
  patternId: PatternTypeSchema,
  title: z.string(),
  severity: PatternSeveritySchema,
  sprintCount: z.number().int().nonnegative(),
  windowCount: z.number().int().nonnegative(),
})
export type IssueBadge = z.infer<typeof IssueBadgeSchema>

export const IssueBadgesResponseSchema = z.object({ badges: z.array(IssueBadgeSchema) })
export type IssueBadgesResponse = z.infer<typeof IssueBadgesResponseSchema>

export const TeamOptionSchema = z.object({
  teamId: z.string(),
  teamName: z.string(),
  boardId: z.number().nullable(),
})
export type TeamOption = z.infer<typeof TeamOptionSchema>

export const VelocityPointSchema = z.object({
  sprintId: z.string(),
  sprintName: z.string(),
  completionRate: z.number(),
})
export type VelocityPoint = z.infer<typeof VelocityPointSchema>

export const DashboardSchema = z.object({
  config: TeamConfigSchema,
  healthScore: HealthScoreSchema,
  trend: z.enum(['improving', 'declining', 'stable']),
  previousScore: z.number().nullable(),
  patterns: z.array(DetectedPatternSchema),
  forecast: SprintForecastSchema,
  velocity: z.array(VelocityPointSchema),
  retroActions: z.array(RetroActionSchema),
  notification: NotificationRecordSchema.nullable(),
})
export type Dashboard = z.infer<typeof DashboardSchema>

export const DashboardResponseSchema = z.object({
  teamId: z.string().nullable(),
  teams: z.array(TeamOptionSchema),
  dashboard: DashboardSchema.nullable(),
})
export type DashboardResponse = z.infer<typeof DashboardResponseSchema>

export const FindResolverResponseSchema = z.object({
  resolvers: z.array(z.object({ record: ResolverRecordSchema, score: z.number() })),
  matchStrategy: z.enum(['scored', 'fallback']),
})
export type FindResolverResponse = z.infer<typeof FindResolverResponseSchema>

export const AddRetroActionResponseSchema = z.object({
  success: z.literal(true),
  retroAction: RetroActionSchema,
})

export const LinkRetroPageResponseSchema = z.object({
  success: z.literal(true),
  parsedActions: z.array(z.string()),
})
export type LinkRetroPageResponse = z.infer<typeof LinkRetroPageResponseSchema>

export const CompareTeamsResponseSchema = z.object({
  comparison: z.array(TeamHealthComparisonSchema),
})
export type CompareTeamsResponse = z.infer<typeof CompareTeamsResponseSchema>

export const AdminBoardsResponseSchema = z.object({
  boards: z.array(
    z.object({
      id: z.number(),
      name: z.string(),
      type: z.string().nullable(),
      projectKey: z.string().nullable(),
    }),
  ),
})
export type AdminBoardsResponse = z.infer<typeof AdminBoardsResponseSchema>

export const AdminStateResponseSchema = z.object({
  teams: z.array(
    z.object({
      teamId: z.string(),
      teamName: z.string(),
      config: TeamConfigSchema.nullable(),
    }),
  ),
  scannerStatus: ScannerStatusSchema.nullable(),
})
export type AdminStateResponse = z.infer<typeof AdminStateResponseSchema>

export const ConfigureTeamResponseSchema = z.object({
  success: z.literal(true),
  updatedConfig: TeamConfigSchema,
})
export type ConfigureTeamResponse = z.infer<typeof ConfigureTeamResponseSchema>

export const SeedDemoDataResponseSchema = z.object({
  success: z.boolean(),
  teamsSeeded: z.number().int().nonnegative(),
  sprintsSeeded: z.number().int().nonnegative(),
  patternsGenerated: z.number().int().nonnegative(),
})
export type SeedDemoDataResponse = z.infer<typeof SeedDemoDataResponseSchema>

export const ClearDataResponseSchema = z.object({
  success: z.boolean(),
  keysCleared: z.number().int().nonnegative(),
})
export type ClearDataResponse = z.infer<typeof ClearDataResponseSchema>
