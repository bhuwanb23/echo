import type { HandlerEvent } from '../types/index.js'

export interface ProjectPageResult {
  patterns: []
  healthScore: number
}

/** Phase 0 stub — Project Page resolver (Flow F lands in UI phase). */
export async function projectPage(_event: HandlerEvent): Promise<ProjectPageResult> {
  return { patterns: [], healthScore: 100 }
}
