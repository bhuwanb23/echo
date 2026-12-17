import { makeResolver } from '@forge/resolver'
import { z } from 'zod'

import { createClearDataHandler } from '../actions/clearData.js'
import { createConfigureHandler } from '../actions/configure.js'
import { createSeedDemoDataHandler } from '../actions/seedDemo.js'
import { resolveDeps } from '../actions/shared.js'
import type { ActionDeps } from '../actions/shared.js'
import { listBoards } from '../api/jiraAgile.js'
import type { ScannerStatus, TeamConfig } from '../types/index.js'

/**
 * Admin Page resolver (§6.3): board discovery, admin state (configs +
 * scanner status), and delegates to configure/seedDemoData/clearData.
 * New-team ids derive from the board's projectKey slug.
 */

export interface AdminBoard {
  id: number
  name: string
  type: string | null
  projectKey: string | null
}

export interface AdminTeamState {
  teamId: string
  teamName: string
  config: TeamConfig | null
}

export interface AdminState {
  teams: AdminTeamState[]
  scannerStatus: ScannerStatus | null
}

const ConfigureTeamInputSchema = z.object({
  teamId: z.string().min(1).optional(),
  boardId: z.number().int().nonnegative(),
  projectKey: z.string().min(1).optional(),
  config: z.record(z.string(), z.unknown()),
})

export interface AdminPageMethods {
  listBoards(payload?: unknown): Promise<{ boards: AdminBoard[] }>
  getAdminState(payload?: unknown): Promise<AdminState>
  configureTeam(payload: unknown): Promise<unknown>
  seedDemoData(payload: unknown): Promise<unknown>
  clearData(payload: unknown): Promise<unknown>
}

function asPayload(payload: unknown): Record<string, unknown> {
  return typeof payload === 'object' && payload !== null
    ? (payload as Record<string, unknown>)
    : {}
}

/** `PROJ` → `proj`; any non-alphanumerics collapse to '-'. */
export function slugifyProjectKey(projectKey: string): string {
  return projectKey
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export function createAdminPageMethods(depsInput?: Partial<ActionDeps>): AdminPageMethods {
  const deps = resolveDeps(depsInput)
  const runConfigure = createConfigureHandler(deps)
  const runSeed = createSeedDemoDataHandler(deps)
  const runClear = createClearDataHandler(deps)

  return {
    async listBoards() {
      const boards = await listBoards(deps.transport)
      return {
        boards: boards.map((board) => ({
          id: board.id,
          name: board.name,
          type: board.type ?? null,
          projectKey: board.location.projectKey ?? null,
        })),
      }
    },

    async getAdminState() {
      const registry = (await deps.storage.getTeamRegistry()) ?? []
      const teams: AdminTeamState[] = []
      for (const entry of registry) {
        teams.push({
          teamId: entry.teamId,
          teamName: entry.teamName === '' ? entry.teamId : entry.teamName,
          config: await deps.storage.getConfig(entry.teamId),
        })
      }
      return { teams, scannerStatus: await deps.storage.getScannerStatus() }
    },

    async configureTeam(payload: unknown) {
      const input = ConfigureTeamInputSchema.parse(payload ?? {})
      const derived =
        input.projectKey !== undefined ? slugifyProjectKey(input.projectKey) : ''
      const teamId = input.teamId ?? (derived !== '' ? derived : `board-${input.boardId}`)
      return runConfigure({
        payload: { teamId, config: { ...input.config, boardId: input.boardId } },
      })
    },

    async seedDemoData(payload: unknown) {
      return runSeed({ payload: asPayload(payload) })
    },

    async clearData(payload: unknown) {
      return runClear({ payload: asPayload(payload) })
    },
  }
}

const methods = createAdminPageMethods()

export const adminPage = makeResolver({
  listBoards: ({ payload }: { payload: unknown }) => methods.listBoards(payload),
  getAdminState: ({ payload }: { payload: unknown }) => methods.getAdminState(payload),
  configureTeam: ({ payload }: { payload: unknown }) => methods.configureTeam(payload),
  seedDemoData: ({ payload }: { payload: unknown }) => methods.seedDemoData(payload),
  clearData: ({ payload }: { payload: unknown }) => methods.clearData(payload),
})
