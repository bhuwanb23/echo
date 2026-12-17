import { describe, expect, it } from 'vitest'

import {
  adfNodeText,
  parseRetroActionsFromAdf,
} from '../../src/api/adfParser.js'
import {
  getConfluencePage,
  listRetroPages,
  parseRetroActions,
} from '../../src/api/confluence.js'

import { FakeTransport, jsonResponse } from './fakes.js'

const text = (t: string) => ({ type: 'text', text: t })
const para = (...children: unknown[]) => ({ type: 'paragraph', content: children })
const cell = (...children: unknown[]) => ({ type: 'tableCell', content: children })
const headerCell = (...children: unknown[]) => ({ type: 'tableHeaderCell', content: children })
const row = (...cells: unknown[]) => ({ type: 'tableRow', content: cells })

function retroDoc(actionHeader = 'Action items'): unknown {
  return {
    type: 'doc',
    content: [
      {
        type: 'table',
        content: [
          row(headerCell(para(text('What went well'))), headerCell(para(text(actionHeader))), headerCell(para(text('Owner')))),
          row(cell(para(text('Shipped on time'))), cell(para(text('Pre-align with Auth'))), cell(para(text('Priya')))),
          row(
            cell(para(text('Tests passed'))),
            cell(para(text('Add')), para(text('intake protocol'))),
            cell(para(text('Sarah'))),
          ),
        ],
      },
    ],
  }
}

describe('parseRetroActionsFromAdf (structural only)', () => {
  it('extracts the action column, joining multi-paragraph cells', () => {
    expect(parseRetroActionsFromAdf(retroDoc())).toEqual([
      'Pre-align with Auth',
      'Add intake protocol',
    ])
    expect(adfNodeText(para(text(' a '), text('b')))).toBe('a b')
  })

  it('matches header variants case-insensitively', () => {
    expect(parseRetroActionsFromAdf(retroDoc('ACTION'))).toHaveLength(2)
    expect(parseRetroActionsFromAdf(retroDoc('action owner'))).toHaveLength(2)
  })

  it('returns [] for no table, no action column, and non-ADF input', () => {
    expect(parseRetroActionsFromAdf({ type: 'doc', content: [para(text('hi'))] })).toEqual([])
    expect(parseRetroActionsFromAdf(retroDoc('Notes'))).toEqual([])
    expect(parseRetroActionsFromAdf(null)).toEqual([])
    expect(parseRetroActionsFromAdf('plain string')).toEqual([])
    expect(parseRetroActionsFromAdf({ type: 'doc', content: [] })).toEqual([])
  })
})

describe('confluence client', () => {
  it('fetches a page in atlas_doc_format and parses its retro actions', async () => {
    const transport = new FakeTransport({
      confluence: async (path) => {
        expect(path).toContain('body-format=atlas_doc_format')
        return jsonResponse({
          id: '99',
          title: 'Sprint 45 Retrospective',
          body: { atlas_doc_format: retroDoc() },
        })
      },
    })
    const page = await getConfluencePage('99', transport)
    expect(parseRetroActions(page)).toEqual(['Pre-align with Auth', 'Add intake protocol'])
  })

  it('discovers retro pages by title (Retro / Retrospective)', async () => {
    const transport = new FakeTransport({
      confluence: async () =>
        jsonResponse({
          results: [
            { id: '1', title: 'Sprint 45 Retrospective' },
            { id: '2', title: 'Team Handbook' },
            { id: '3', title: 'retro notes draft' },
          ],
        }),
    })
    const pages = await listRetroPages('TEAM', transport)
    expect(pages.map((p) => p.id)).toEqual(['1', '3'])
  })

  it('falls back to the storage-format body when atlas_doc_format is absent', () => {
    const page = {
      id: '7',
      title: 'Retro',
      body: { storage: retroDoc('Action') },
    }
    expect(parseRetroActions(page)).toEqual(['Pre-align with Auth', 'Add intake protocol'])
    expect(parseRetroActions({ id: '8', body: {} })).toEqual([])
  })

  it('drops pages without titles during retro discovery', async () => {
    const transport = new FakeTransport({
      confluence: async () =>
        jsonResponse({ results: [{ id: '1' }, { id: '2', title: 'Sprint retro' }] }),
    })
    const pages = await listRetroPages('TEAM', transport)
    expect(pages.map((p) => p.id)).toEqual(['2'])
  })
})
