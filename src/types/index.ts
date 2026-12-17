/**
 * Type barrel (Phase 1). Every data shape is a Zod schema in a domain file;
 * TS types are inferred via z.infer. Handler scaffolding types stay here.
 */
export * from './pattern.js'
export * from './snapshot.js'
export * from './resolver.js'
export * from './config.js'
export * from './retro.js'
export * from './health.js'
export * from './issueIndex.js'
export * from './forecast.js'
export * from './registry.js'
export * from './notification.js'
export * from './scanner.js'

export interface HandlerEvent {
  payload?: Record<string, unknown>
}

export interface ScaffoldActionResult {
  ok: true
  action: string
  phase: 0
  message: string
}
