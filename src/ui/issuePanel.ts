import { makeResolver } from '@forge/resolver'
import { z } from 'zod'

import { resolveDeps, sortPatterns } from '../actions/shared.js'
import type { ActionDeps } from '../actions/shared.js'
import { PatternSeveritySchema, PatternTypeSchema } from '../types/index.js'

/**
 * Issue Panel resolver (§6.1). Frontend invokes `getIssueBadges`; empty
 * badges → the panel renders nothing. Badges join the issue-index linkage
 * (written by enrichIssueIndex at snapshot time) against the team's latest
 * ACTIVE patterns.
 */

export const IssueBadgeSchema = z.object({
  patternId: PatternTypeSchema,
  title: z.string(),
  severity: PatternSeveritySchema,
  sprintCount: z.number().int().nonnegative(),
  windowCount: z.number().int().nonnegative(),
})
export type IssueBadge = z.infer<typeof IssueBadgeSchema>

const GetIssueBadgesInputSchema = z.object({
  issueKey: z.string().min(1),
})

export interface IssuePanelMethods {
  getIssueBadges(payload: unknown): Promise<{ badges: IssueBadge[] }>
}

export function createIssuePanelMethods(depsInput?: Partial<ActionDeps>): IssuePanelMethods {
  const deps = resolveDeps(depsInput)
  return {
    async getIssueBadges(payload: unknown) {
      const { issueKey } = GetIssueBadgesInputSchema.parse(payload ?? {})
      const index = await deps.storage.getIssueIndex(issueKey)
      if (index === null || index.patternIds.length === 0) return { badges: [] }
      const patterns = (await deps.storage.getLatestPatterns(index.teamId)) ?? []
      const wanted = new Set(index.patternIds)
      const badges = sortPatterns(
        patterns.filter((pattern) => pattern.active && wanted.has(pattern.patternId)),
      ).map((pattern) => ({
        patternId: pattern.patternId,
        title: pattern.title,
        severity: pattern.severity,
        sprintCount: pattern.sprintCount,
        windowCount: pattern.windowCount,
      }))
      return { badges: badges.map((badge) => IssueBadgeSchema.parse(badge)) }
    },
  }
}

const methods = createIssuePanelMethods()

export const issuePanel = makeResolver({
  getIssueBadges: ({ payload }: { payload: unknown }) => methods.getIssueBadges(payload),
})
