import type { HandlerEvent, ScaffoldActionResult } from '../types/index.js'

/** Phase 0 scaffold stub — handler implemented in its feature phase. */
export async function addRetroAction(
  _event: HandlerEvent,
): Promise<ScaffoldActionResult> {
  return { ok: true, action: 'add-retro-action', phase: 0, message: 'Phase 0 scaffold — not yet implemented.' }
}

