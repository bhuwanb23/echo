import type { HandlerEvent } from '../types/index.js'

export interface ScannerResult {
  scannedBoards: number
  message: string
}

/** Phase 0 stub — daily/hourly scanner (locked §14 logic lands in scheduler phase). */
export async function sprintScanner(_event: HandlerEvent): Promise<ScannerResult> {
  return { scannedBoards: 0, message: 'Phase 0 scaffold — scanner not yet implemented.' }
}
