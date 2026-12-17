import { describe, expect, it } from 'vitest'

import { createAddRetroActionHandler } from '../../src/actions/retroAction.js'
import { createLinkRetroPageHandler } from '../../src/actions/retroPage.js'
import { createCompareTeamsHandler } from '../../src/actions/compareTeams.js'
import { createConfigureHandler } from '../../src/actions/configure.js'
import { createGetTeamHealthHandler } from '../../src/actions/teamHealth.js'
import { createForgeStorage } from '../../src/storage/forgeStorage.js'
import { createDefaultTeamConfig } from '../../src/types/index.js'
import type { HandlerEvent } from '../../src/types/index.js'
import { EchoError } from '../../src/utils/errors.js'

import { FakeStorageClient, FakeTransport, jsonResponse } from '../api/fakes.js'
import { ISO, validPattern } from '../types/fixtures.js'

const event = (payload: Record<string, unknown>): HandlerEvent => ({ payload })
const clock = () => ISO

describe('addRetroAction action', () => {
  it('appends with clock timestamp and persists across calls', async () => {
    const storage = createForgeStorage(new FakeStorageClient())
    const handler = createAddRetroActionHandler({ storage, nowIso: clock })
    const first = await handler(
      event({
        teamId: 'horizon',
        sprintId: '45',
        patternId: 'velocity-decay',
        actionText: 'Slice issues smaller',
      }),
    )
    expect(first.success).toBe(true)
    expect(first.retroAction.createdAt).toBe(ISO)
    expect(first.retroAction.patternId).toBe('velocity-decay')
    expect(first.retroAction.resolvedAt).toBeNull()

    await handler(
      event({
        teamId: 'horizon',
        sprintId: '45',
        patternId: 'velocity-decay',
        actionText: 'Mid-sprint checkpoint',
      }),
    )
    const stored = await storage.getRetroActions('horizon')
    expect(stored?.map((a) => a.actionText)).toEqual([
      'Slice issues smaller',
      'Mid-sprint checkpoint',
    ])
  })
})

const text = (t: string) => ({ type: 'text', text: t })
const para = (...children: unknown[]) => ({ type: 'paragraph', content: children })
const cell = (...children: unknown[]) => ({ type: 'tableCell', content: children })
const headerCell = (...children: unknown[]) => ({ type: 'tableHeaderCell', content: children })
const row = (...cells: unknown[]) => ({ type: 'tableRow', content: cells })

describe('linkRetroPage action', () => {
  it('imports ADF table actions as unlinked retro entries', async () => {
    const storage = createForgeStorage(new FakeStorageClient())
    const transport = new FakeTransport({
      confluence: async (path) => {
        expect(path).toContain('body-format=atlas_doc_format')
        return jsonResponse({
          id: '99',
          title: 'Sprint 45 Retro',
          body: {
            atlas_doc_format: {
              type: 'doc',
              content: [
                {
                  type: 'table',
                  content: [
                    row(headerCell(para(text('Went well'))), headerCell(para(text('Action items')))),
                    row(cell(para(text('Shipped'))), cell(para(text('Pre-align with Auth')))),
                    row(cell(para(text('Tests'))), cell(para(text('Add intake protocol')))),
                  ],
                },
              ],
            },
          },
        })
      },
    })
    const handler = createLinkRetroPageHandler({ storage, transport, nowIso: clock })
    const out = await handler(event({ teamId: 'horizon', sprintId: '45', pageId: '99' }))
    expect(out.parsedActions).toEqual(['Pre-align with Auth', 'Add intake protocol'])
    const stored = await storage.getRetroActions('horizon')
    expect(stored).toHaveLength(2)
    expect(stored?.[0]?.patternId).toBeNull()
    expect(stored?.[0]?.linkedPageId).toBe('99')
  })
})

describe('getTeamHealth action', () => {
  it('first call: stable with previousScore null; persists computed health', async () => {
    const storage = createForgeStorage(new FakeStorageClient())
    await storage.setLatestPatterns('horizon', [validPattern()])
    const handler = createGetTeamHealthHandler({ storage, nowIso: clock })
    const out = await handler(event({ teamId: 'horizon' }))
    expect(out.healthScore.score).toBe(77) // critical + worsening = 23
    expect(out.trend).toBe('stable')
    expect(out.previousScore).toBeNull()
    await expect(storage.getLatestHealth('horizon')).resolves.toEqual(out.healthScore)
  })

  it('trends against the previously persisted score', async () => {
    const storage = createForgeStorage(new FakeStorageClient())
    await storage.setLatestPatterns('horizon', [validPattern()])
    const handler = createGetTeamHealthHandler({ storage, nowIso: clock })
    await handler(event({ teamId: 'horizon' }))

    await storage.setLatestPatterns('horizon', [])
    const improved = await handler(event({ teamId: 'horizon' }))
    expect(improved.healthScore.score).toBe(100)
    expect(improved.trend).toBe('improving')
    expect(improved.previousScore).toBe(77)

    const steady = await handler(event({ teamId: 'horizon' }))
    expect(steady.trend).toBe('stable')
    expect(steady.previousScore).toBe(100)

    await storage.setLatestPatterns('horizon', [validPattern()])
    const declined = await handler(event({ teamId: 'horizon' }))
    expect(declined.trend).toBe('declining')
    expect(declined.previousScore).toBe(100)
  })
})

describe('compareTeams action', () => {
  it('ranks worst first with names, counts and top patterns; accepts comma string', async () => {
    const storage = createForgeStorage(new FakeStorageClient())
    await storage.setLatestPatterns('horizon', [validPattern()])
    await storage.setLatestPatterns('platform', [])
    await storage.setTeamRegistry([
      { teamId: 'horizon', teamName: 'Horizon Squad' },
      { teamId: 'platform', teamName: '' },
    ])
    const handler = createCompareTeamsHandler({ storage, nowIso: clock })
    const out = await handler(event({ teamIds: 'platform,horizon' }))
    expect(out.comparison.map((c) => c.teamId)).toEqual(['horizon', 'platform'])
    expect(out.comparison[0]).toMatchObject({
      teamName: 'Horizon Squad',
      healthScore: 77,
      patternCount: 1,
      topPattern: 'recurring-external-blocker',
    })
    expect(out.comparison[1]).toMatchObject({
      teamName: 'platform',
      healthScore: 100,
      patternCount: 0,
      topPattern: null,
    })
  })

  it('dedupes team ids and rejects more than 5', async () => {
    const handler = createCompareTeamsHandler({
      storage: createForgeStorage(new FakeStorageClient()),
      nowIso: clock,
    })
    const deduped = await handler(event({ teamIds: ['horizon', 'horizon'] }))
    expect(deduped.comparison).toHaveLength(1)
    await expect(
      handler(event({ teamIds: ['a', 'b', 'c', 'd', 'e', 'f'] })),
    ).rejects.toThrow()
  })
})

describe('configure action', () => {
  it('creates defaults for a new team carrying boardId and registers it', async () => {
    const storage = createForgeStorage(new FakeStorageClient())
    const handler = createConfigureHandler({ storage, nowIso: clock })
    const out = await handler(event({ teamId: 'horizon', config: { boardId: 7 } }))
    expect(out.success).toBe(true)
    expect(out.updatedConfig.boardId).toBe(7)
    expect(out.updatedConfig.velocityMetric).toBe('count')
    expect(out.updatedConfig.sprintLookback).toBe(8)
    await expect(storage.getTeamRegistry()).resolves.toEqual([
      { teamId: 'horizon', teamName: '' },
    ])
  })

  it('merges partials including nested thresholds; accepts JSON string config', async () => {
    const storage = createForgeStorage(new FakeStorageClient())
    await storage.setConfig('horizon', createDefaultTeamConfig('horizon', 7))
    const handler = createConfigureHandler({ storage, nowIso: clock })
    const out = await handler(
      event({
        teamId: 'horizon',
        config: JSON.stringify({ sprintLookback: 10, thresholds: { minSprintsForPattern: 2 } }),
      }),
    )
    expect(out.updatedConfig.sprintLookback).toBe(10)
    expect(out.updatedConfig.thresholds.minSprintsForPattern).toBe(2)
    expect(out.updatedConfig.thresholds.criticalSprintRatio).toBe(0.75)
    expect(out.updatedConfig.boardId).toBe(7)
  })

  it('throws when a new team lacks boardId', async () => {
    const handler = createConfigureHandler({
      storage: createForgeStorage(new FakeStorageClient()),
      nowIso: clock,
    })
    await expect(handler(event({ teamId: 'ghost', config: {} }))).rejects.toBeInstanceOf(EchoError)
  })
})
