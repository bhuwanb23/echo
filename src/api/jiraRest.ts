import { z } from 'zod'

import { defaultForgeTransport, getJsonParsed } from './transport.js'
import type { ForgeTransport } from './transport.js'

/** Jira REST API v3 client (Phase 2 §2.1). */

export const ChangelogItemSchema = z.object({
  field: z.string().nullish(),
  fromString: z.string().nullish(),
  toString: z.string().nullish(),
})
export type ChangelogItem = z.infer<typeof ChangelogItemSchema>

export const ChangelogEntrySchema = z.object({
  created: z.string(),
  items: z.array(ChangelogItemSchema),
  // Phase 3: who made this change (injector/resolver attribution). Tolerated
  // as absent — older payloads and some endpoints omit it.
  author: z
    .object({ accountId: z.string().optional(), displayName: z.string().optional() })
    .nullish(),
})
export type ChangelogEntry = z.infer<typeof ChangelogEntrySchema>

const ChangelogResponseSchema = z.object({
  values: z.array(ChangelogEntrySchema),
  total: z.number().optional(),
  startAt: z.number().optional(),
  maxResults: z.number().optional(),
})

const AccountRefSchema = z.object({
  accountId: z.string().optional(),
  displayName: z.string().optional(),
})

export const IssueDetailSchema = z.object({
  key: z.string(),
  fields: z.looseObject({
    summary: z.string().optional(),
    status: z.object({ name: z.string().optional() }).nullish(),
    assignee: AccountRefSchema.nullable().nullish(),
    reporter: AccountRefSchema.nullable().nullish(),
    created: z.string().optional(),
    resolutiondate: z.string().nullable().nullish(),
    labels: z.array(z.string()).optional(),
    components: z.array(z.object({ name: z.string().optional() })).optional(),
    issuelinks: z
      .array(
        z.looseObject({
          type: z.object({ name: z.string().optional() }).nullish(),
          inwardIssue: z.object({ key: z.string() }).nullish(),
          outwardIssue: z.object({ key: z.string() }).nullish(),
        }),
      )
      .optional(),
  }),
})
export type IssueDetail = z.infer<typeof IssueDetailSchema>

const UserSchema = z.object({
  accountId: z.string().optional(),
  displayName: z.string(),
})
export type JiraUser = z.infer<typeof UserSchema>

export async function getIssueChangelog(
  issueKey: string,
  transport: ForgeTransport = defaultForgeTransport,
): Promise<ChangelogEntry[]> {
  const path = `/rest/api/3/issue/${encodeURIComponent(issueKey)}/changelog`
  const parsed = await getJsonParsed(ChangelogResponseSchema, transport, 'jira', path)
  return parsed.values
}

export async function getIssueDetail(
  issueKey: string,
  fields?: string[],
  transport: ForgeTransport = defaultForgeTransport,
): Promise<IssueDetail> {
  const fieldsParam =
    fields !== undefined && fields.length > 0 ? `?fields=${fields.join(',')}` : ''
  const path = `/rest/api/3/issue/${encodeURIComponent(issueKey)}${fieldsParam}`
  return getJsonParsed(IssueDetailSchema, transport, 'jira', path)
}

/** AccountId → displayName. Endpoint form (?accountId=) to verify Day 1. */
export async function getUserDisplayName(
  accountId: string,
  transport: ForgeTransport = defaultForgeTransport,
): Promise<string> {
  const path = `/rest/api/3/user?accountId=${encodeURIComponent(accountId)}`
  const user = await getJsonParsed(UserSchema, transport, 'jira', path)
  return user.displayName
}
