import { describe, expect, it } from 'vitest'

import { createGetSprintForecastHandler } from '../../src/actions/forecast.js'
import { createGetPatternDetailHandler } from '../../src/actions/patternDetail.js'
import { createGetPatternsHandler } from '../../src/actions/patterns.js'
import { createForgeStorage } from '../../src/storage/forgeStorage.js'
import type { DetectedPattern, HandlerEvent } from '../../src/types/index.js'
import { EchoError } from '../../src/utils/errors.js'

import { FakeStorageClient, FakeTransport, jsonResponse } from '../api/fakes.js'
import { ISO, sprintSeries, validPattern } from '../types/fixtures.js'

const event = (payload: Record<string, unknown>): HandlerEvent => ({ payload })
const clock = () => ISO

async function storageWithPatterns(patterns: DetectedPattern[]) {
  const storage = createForgeStorage(new FakeStorageClient())
  await storage.setLatestPatterns('horizon', patterns)
  return storage
}

describe('getPatterns action', () => {
  it('sorts by severity then trend, filters, limits (default 10)', async () => {
    const medium = validPattern({ patternId: 'velocity-decay', severity: 'medium', trend: 'stable' })
    const criticalImproving = validPattern({
      patternId: 'bottleneck-person',
      severity: 'critical',
      trend: 'improving',
    })
    const criticalWorsening = validPattern({
      patternId: 'recurring-external-blocker',
      severity: 'critical',
      trend: 'worsening',
    })
    const storage = await storageWithPatterns([medium, criticalImproving, criticalWorsening])
    const handler = createGetPatternsHandler({ storage, nowIso: clock })

    const out = await handler(event({ teamId: 'horizon' }))
    expect(out.patterns.map((p) => p.patternId)).toEqual([
      'recurring-external-blocker',
      'bottleneck-person',
      'velocity-decay',
    ])
    expect(out.generatedAt).toBe(ISO)

    const filtered = await handler(event({ teamId: 'horizon', severityFilter: 'critical' }))
    expect(filtered.patterns).toHaveLength(2)

    const limited = await handler(event({ teamId: 'horizon', limit: 1 }))
    expect(limited.patterns).toHaveLength(1)

    const many = await storageWithPatterns(
      Array.from({ length: 12 }, (_, i) =>
        validPattern({ patternId: 'velocity-decay', title: `P${i}` }),
      ),
    )
    const defaulted = await createGetPatternsHandler({ storage: many, nowIso: clock })(
      event({ teamId: 'horizon' }),
    )
    expect(defaulted.patterns).toHaveLength(10)
  })

  it('loads history when sprintId is given; empty when nothing stored', async () => {
    const storage = await storageWithPatterns([validPattern()])
    await storage.setPatternHistory('horizon', '44', [
      validPattern({ patternId: 'velocity-decay' }),
    ])
    const handler = createGetPatternsHandler({ storage, nowIso: clock })
    const history = await handler(event({ teamId: 'horizon', sprintId: '44' }))
    expect(history.patterns.map((p) => p.patternId)).toEqual(['velocity-decay'])

    const empty = await createGetPatternsHandler({
      storage: createForgeStorage(new FakeStorageClient()),
      nowIso: clock,
    })(event({ teamId: 'ghost' }))
    expect(empty.patterns).toEqual([])
  })
})

describe('getPatternDetail action', () => {
  it('returns highest-ranked instance with evidence and related retro actions', async () => {
    const storage = await storageWithPatterns([
      validPattern({ severity: 'medium', trend: 'stable' }),
      validPattern({ severity: 'critical', trend: 'worsening' }),
    ])
    await storage.setRetroActions('horizon', [
      {
        sprintId: '44',
        patternId: 'velocity-decay',
        actionText: 'Unrelated',
        createdAt: ISO,
        resolvedAt: null,
        linkedPageId: null,
        ownerAccountId: null,
      },
      {
        sprintId: '45',
        patternId: 'recurring-external-blocker',
        actionText: 'Pre-align with Auth',
        createdAt: ISO,
        resolvedAt: null,
        linkedPageId: null,
        ownerAccountId: 'acc-9',
      },
    ])
    const handler = createGetPatternDetailHandler({ storage, nowIso: clock })
    const out = await handler(
      event({ teamId: 'horizon', patternId: 'recurring-external-blocker' }),
    )
    expect(out.pattern.severity).toBe('critical')
    expect(out.fullEvidence).toEqual(out.pattern.evidence)
    expect(out.relatedRetroActions.map((a) => a.actionText)).toEqual(['Pre-align with Auth'])
  })

  it('throws NOT_FOUND when the pattern is absent', async () => {
    const storage = await storageWithPatterns([validPattern()])
    const handler = createGetPatternDetailHandler({ storage, nowIso: clock })
    await expect(
      handler(event({ teamId: 'horizon', patternId: 'carry-over-cascade' })),
    ).rejects.toMatchObject({ code: 'NOT_FOUND' })
    await expect(
      handler(event({ teamId: 'horizon', patternId: 'carry-over-cascade' })),
    ).rejects.toBeInstanceOf(EchoError)
  })
})

describe('getSprintForecast action', () => {
  function listTransport(sprintIds: number[]): FakeTransport {
    return new FakeTransport({
      jira: async () =>
        jsonResponse({
          values: sprintIds.map((id, i) => ({
            id,
            name: `Sprint ${id}`,
            state: 'closed',
            startDate: `2026-0${(i % 8) + 1}-05T09:00:00.000Z`,
            endDate: `2026-0${(i % 8) + 1}-19T09:00:00.000Z`,
          })),
          isLast: true,
          startAt: 0,
          maxResults: 50,
        }),
    })
  }

  it('forecasts from stored snapshots and latest patterns', async () => {
    const storage = createForgeStorage(new FakeStorageClient())
    const series = sprintSeries(8, () => ({ completionRate: 0.8 }))
    for (const snapshot of series) {
      await storage.setSnapshot('horizon', snapshot.sprintId, snapshot)
    }
    await storage.setLatestPatterns('horizon', [
      validPattern({ patternId: 'velocity-decay' }),
    ])
    const handler = createGetSprintForecastHandler({
      storage,
      transport: listTransport(series.map((s) => Number(s.sprintId))),
      nowIso: clock,
    })
    const out = await handler(event({ teamId: 'horizon', boardId: 7 }))
    expect(out.forecast.baselineRate).toBeCloseTo(80)
    expect(out.forecast.predictedCompletionRate).toBeCloseTo(65) // -15 velocity decay
    expect(out.forecast.confidence).toBe('high')
    expect(out.currentPatterns).toHaveLength(1)
  })

  it('empty history forecasts floor with low confidence', async () => {
    const handler = createGetSprintForecastHandler({
      storage: createForgeStorage(new FakeStorageClient()),
      transport: listTransport([]),
      nowIso: clock,
    })
    const out = await handler(event({ teamId: 'ghost', boardId: 7 }))
    expect(out.forecast.predictedCompletionRate).toBe(5)
    expect(out.forecast.confidence).toBe('low')
    expect(out.currentPatterns).toEqual([])
  })
})
