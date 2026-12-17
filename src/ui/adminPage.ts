import type { HandlerEvent } from '../types/index.js'

export interface AdminPageResult {
  configured: false
}

/** Phase 0 stub — Admin Page resolver (config UI lands in UI phase). */
export async function adminPage(_event: HandlerEvent): Promise<AdminPageResult> {
  return { configured: false }
}
