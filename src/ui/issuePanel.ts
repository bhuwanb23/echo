import type { HandlerEvent } from '../types/index.js'

export interface IssuePanelResult {
  patterns: []
}

/** Phase 0 stub — Issue Panel resolver (Flow E lands in UI phase). */
export async function issuePanel(_event: HandlerEvent): Promise<IssuePanelResult> {
  return { patterns: [] }
}
