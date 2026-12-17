import { z } from 'zod'

import { parseRetroActionsFromAdf } from './adfParser.js'
import { defaultForgeTransport, getJsonParsed } from './transport.js'
import type { ForgeTransport } from './transport.js'

/** Confluence REST client (Phase 2 §2.3). Body handled as opaque ADF for the parser. */

export const ConfluencePageSchema = z.looseObject({
  id: z.string(),
  title: z.string().nullish(),
  body: z
    .looseObject({
      atlas_doc_format: z.unknown().optional(),
      storage: z.unknown().optional(),
    })
    .nullish(),
})
export type ConfluencePage = z.infer<typeof ConfluencePageSchema>

const PagesListSchema = z.object({
  results: z.array(
    z.looseObject({
      id: z.string(),
      title: z.string().nullish(),
    }),
  ),
})

export interface RetroPageRef {
  id: string
  title: string | null
}

export async function getConfluencePage(
  pageId: string,
  transport: ForgeTransport = defaultForgeTransport,
): Promise<ConfluencePage> {
  const path = `/wiki/api/v2/pages/${encodeURIComponent(pageId)}?body-format=atlas_doc_format`
  return getJsonParsed(ConfluencePageSchema, transport, 'confluence', path)
}

/** Auto-discovery: pages whose title contains "retro" (case-insensitive). */
export async function listRetroPages(
  spaceKey: string,
  transport: ForgeTransport = defaultForgeTransport,
): Promise<RetroPageRef[]> {
  const path = `/wiki/api/v2/spaces/${encodeURIComponent(spaceKey)}/pages?limit=50`
  const parsed = await getJsonParsed(PagesListSchema, transport, 'confluence', path)
  return parsed.results
    .map((page) => ({ id: page.id, title: page.title ?? null }))
    .filter(
      (page) =>
        page.title !== null &&
        (page.title.toLowerCase().includes('retro') ||
          page.title.toLowerCase().includes('retrospective')),
    )
}

export function getPageAdfBody(page: ConfluencePage): unknown {
  return page.body?.atlas_doc_format ?? page.body?.storage ?? null
}

/** Raw action strings from a retro page body; [] when no structured table exists. */
export function parseRetroActions(page: ConfluencePage): string[] {
  return parseRetroActionsFromAdf(getPageAdfBody(page))
}
