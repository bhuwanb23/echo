import type { HandlerEvent, ScaffoldActionResult } from '../types/index.js'

/** Phase 0 scaffold stub — handler implemented in its feature phase. */
export async function seedDemoData(
  _event: HandlerEvent,
): Promise<ScaffoldActionResult> {
  return { ok: true, action: 'seed-demo-data', phase: 0, message: 'Phase 0 scaffold — not yet implemented.' }
}

