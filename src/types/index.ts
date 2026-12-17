export type PatternSeverity = 'critical' | 'high' | 'medium'
export type PatternTrend = 'worsening' | 'improving' | 'stable' | 'new'

export const PATTERN_TYPES = [
  'recurring-external-blocker',
  'chronic-scope-injection',
  'retro-not-followed',
  'velocity-decay',
  'bottleneck-person',
  'carry-over-cascade',
  'late-completion-clustering',
  'dependency-concentration',
] as const

export type PatternType = (typeof PATTERN_TYPES)[number]

export interface DetectedPattern {
  type: PatternType
  severity: PatternSeverity
  trend: PatternTrend
  active: boolean
  summary: string
  sprintCount: number
  windowCount: number
}

export interface HandlerEvent {
  payload?: Record<string, unknown>
}

export interface ScaffoldActionResult {
  ok: true
  action: string
  phase: 0
  message: string
}
