import { z } from 'zod'

import type { HandlerEvent } from '../types/index.js'
import {
  createDefaultTeamConfig,
  PatternThresholdsSchema,
  TeamConfigSchema,
} from '../types/index.js'
import type { TeamConfig } from '../types/index.js'
import { EchoError } from '../utils/errors.js'

import {
  omitUndefined,
  parsePayload,
  registerTeam,
  resolveDeps,
} from './shared.js'
import type { ActionDeps } from './shared.js'

/** Action 11 (§4.2): merge a partial config into the stored team config
 * (creating defaults when the partial carries a boardId). */

const PartialThresholdsSchema = PatternThresholdsSchema.partial()

const PartialConfigSchema = TeamConfigSchema.partial().extend({
  thresholds: PartialThresholdsSchema.optional(),
})

const ConfigInputSchema = z.preprocess((value) => {
  if (typeof value === 'string') {
    try {
      return JSON.parse(value) as unknown
    } catch {
      return value
    }
  }
  return value
}, PartialConfigSchema)

export const ConfigureInputSchema = z.object({
  teamId: z.string().min(1),
  config: ConfigInputSchema,
})
export type ConfigureInput = z.infer<typeof ConfigureInputSchema>

export const ConfigureOutputSchema = z.object({
  success: z.literal(true),
  updatedConfig: TeamConfigSchema,
})
export type ConfigureOutput = z.infer<typeof ConfigureOutputSchema>

export function createConfigureHandler(depsInput?: Partial<ActionDeps>) {
  const deps = resolveDeps(depsInput)
  return async (event: HandlerEvent): Promise<ConfigureOutput> => {
    const input = parsePayload(ConfigureInputSchema, event)
    const partial = input.config

    const existing = await deps.storage.getConfig(input.teamId)
    let base: TeamConfig
    if (existing !== null) {
      base = existing
    } else if (partial.boardId !== undefined) {
      base = createDefaultTeamConfig(input.teamId, partial.boardId)
    } else {
      throw new EchoError(
        `Cannot configure new team ${input.teamId} without a boardId`,
        'VALIDATION_ERROR',
        { teamId: input.teamId },
      )
    }

    const thresholdsClean =
      partial.thresholds === undefined ? {} : omitUndefined(partial.thresholds)
    const rest = omitUndefined({ ...partial, thresholds: undefined })
    const merged = TeamConfigSchema.parse({
      ...base,
      ...rest,
      teamId: input.teamId,
      thresholds: { ...base.thresholds, ...thresholdsClean },
    })

    await deps.storage.setConfig(input.teamId, merged)
    await registerTeam(deps.storage, input.teamId)
    return ConfigureOutputSchema.parse({ success: true, updatedConfig: merged })
  }
}

export const configure = createConfigureHandler()
