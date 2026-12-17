import type { DetectedPattern } from '../types/index.js'

export interface DetectionResult {
  patterns: DetectedPattern[]
}

/**
 * Phase 0 stub. Full 8-rule engine lands in the pattern-engine phase.
 * Locked contract: pure function (snapshots) => patterns, no I/O, no Forge.
 */
export function detectPatterns(_snapshots: readonly unknown[]): DetectionResult {
  return { patterns: [] }
}
