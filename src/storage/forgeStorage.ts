import { kvs } from '@forge/kvs'

import type {
  DetectedPattern,
  IssueIndexValue,
  ResolverIndex,
  RetroAction,
  SprintSnapshot,
  TeamConfig,
} from '../types/index.js'
import {
  DetectedPatternSchema,
  IssueIndexValueSchema,
  ResolverIndexSchema,
  RetroActionSchema,
  SprintSnapshotSchema,
  TeamConfigSchema,
} from '../types/index.js'
import { StorageError } from '../utils/errors.js'
import { log } from '../utils/logger.js'
import {
  issueIndexKey,
  ORG_RESOLVER_INDEX_KEY,
  patternsHistoryKey,
  patternsLatestKey,
  retroActionsKey,
  sprintSnapshotKey,
  teamConfigKey,
} from './keys.js'

/**
 * Typed Forge Storage wrapper (Phase 2 §2.4).
 * Deviation (verified Day 1): current Forge storage is `@forge/kvs`
 * (`kvs.get/set`), superseding `@forge/storage`. Default client below is
 * the only place that choice lives; tests inject a fake StorageClient.
 *
 * Reads: missing key or Zod parse failure → log + null (never throw).
 * Writes: validate first, then set; any failure → StorageError(key, operation).
 */
export interface StorageClient {
  get(key: string): Promise<unknown>
  set(key: string, value: unknown): Promise<void>
}

export const defaultStorageClient: StorageClient = {
  get: (key) => kvs.get(key),
  set: (key, value) => kvs.set(key, value),
}

interface SchemaLike<T> {
  parse(data: unknown): T
  safeParse(data: unknown): { success: true; data: T } | { success: false; error: unknown }
}

const DetectedPatternArraySchema = DetectedPatternSchema.array()
const RetroActionArraySchema = RetroActionSchema.array()

export interface ForgeStorage {
  getSnapshot(teamId: string, sprintId: string): Promise<SprintSnapshot | null>
  setSnapshot(teamId: string, sprintId: string, data: SprintSnapshot): Promise<void>
  getLatestPatterns(teamId: string): Promise<DetectedPattern[] | null>
  setLatestPatterns(teamId: string, data: DetectedPattern[]): Promise<void>
  getPatternHistory(
    teamId: string,
    sprintId: string,
  ): Promise<DetectedPattern[] | null>
  setPatternHistory(
    teamId: string,
    sprintId: string,
    data: DetectedPattern[],
  ): Promise<void>
  getResolverIndex(): Promise<ResolverIndex | null>
  setResolverIndex(data: ResolverIndex): Promise<void>
  getConfig(teamId: string): Promise<TeamConfig | null>
  setConfig(teamId: string, data: TeamConfig): Promise<void>
  getIssueIndex(issueKey: string): Promise<IssueIndexValue | null>
  setIssueIndex(issueKey: string, data: IssueIndexValue): Promise<void>
  getRetroActions(teamId: string): Promise<RetroAction[] | null>
  setRetroActions(teamId: string, data: RetroAction[]): Promise<void>
}

export function createForgeStorage(
  client: StorageClient = defaultStorageClient,
): ForgeStorage {
  async function read<T>(key: string, schema: SchemaLike<T>): Promise<T | null> {
    let raw: unknown
    try {
      raw = await client.get(key)
    } catch (err) {
      log('warn', 'storage read failed; returning null', {
        key,
        error: err instanceof Error ? err.message : String(err),
      })
      return null
    }
    if (raw === null || raw === undefined) return null
    const parsed = schema.safeParse(raw)
    if (!parsed.success) {
      log('warn', 'storage value failed schema validation; returning null', {
        key,
        error: String(parsed.error),
      })
      return null
    }
    return parsed.data
  }

  async function write<T>(
    key: string,
    schema: SchemaLike<T>,
    value: T,
    operation: string,
  ): Promise<void> {
    try {
      const validated = schema.parse(value)
      await client.set(key, validated)
    } catch (err) {
      throw new StorageError(
        `Storage ${operation} failed for key ${key}: ${err instanceof Error ? err.message : String(err)}`,
        key,
        operation,
      )
    }
  }

  return {
    getSnapshot: (teamId, sprintId) =>
      read(sprintSnapshotKey(teamId, sprintId), SprintSnapshotSchema),
    setSnapshot: (teamId, sprintId, data) =>
      write(sprintSnapshotKey(teamId, sprintId), SprintSnapshotSchema, data, 'setSnapshot'),
    getLatestPatterns: (teamId) =>
      read(patternsLatestKey(teamId), DetectedPatternArraySchema),
    setLatestPatterns: (teamId, data) =>
      write(patternsLatestKey(teamId), DetectedPatternArraySchema, data, 'setLatestPatterns'),
    getPatternHistory: (teamId, sprintId) =>
      read(patternsHistoryKey(teamId, sprintId), DetectedPatternArraySchema),
    setPatternHistory: (teamId, sprintId, data) =>
      write(
        patternsHistoryKey(teamId, sprintId),
        DetectedPatternArraySchema,
        data,
        'setPatternHistory',
      ),
    getResolverIndex: () => read(ORG_RESOLVER_INDEX_KEY, ResolverIndexSchema),
    setResolverIndex: (data) =>
      write(ORG_RESOLVER_INDEX_KEY, ResolverIndexSchema, data, 'setResolverIndex'),
    getConfig: (teamId) => read(teamConfigKey(teamId), TeamConfigSchema),
    setConfig: (teamId, data) =>
      write(teamConfigKey(teamId), TeamConfigSchema, data, 'setConfig'),
    getIssueIndex: (issueKey) => read(issueIndexKey(issueKey), IssueIndexValueSchema),
    setIssueIndex: (issueKey, data) =>
      write(issueIndexKey(issueKey), IssueIndexValueSchema, data, 'setIssueIndex'),
    getRetroActions: (teamId) => read(retroActionsKey(teamId), RetroActionArraySchema),
    setRetroActions: (teamId, data) =>
      write(retroActionsKey(teamId), RetroActionArraySchema, data, 'setRetroActions'),
  }
}

export const forgeStorage: ForgeStorage = createForgeStorage()
