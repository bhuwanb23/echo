import type { DetectedPattern, SprintSnapshot } from '../types/index.js'

export interface DetectionResult {
  patterns: DetectedPattern[]
}

/**
 * Phase 0/1 stub. Full 8-rule engine lands in the pattern-engine phase.
 * Locked contract: pure function (snapshots) => patterns, no I/O, no Forge.
 */
export function detectPatterns(_snapshots: readonly SprintSnapshot[]): DetectionResult {
  return { patterns: [] }
}
