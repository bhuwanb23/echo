import type {
  PatternSeverity,
  PatternTrend,
  PatternType,
  RetroAction,
} from '@/types/index.js'

/**
 * Pure presentation helpers (Phase 6 §6.1/§6.2). React-free so they are
 * unit-testable in the node environment. Emoji/name map per spec §6.1.
 */

export interface PatternMeta {
  emoji: string
  name: string
}

export const PATTERN_META: Record<PatternType, PatternMeta> = {
  'recurring-external-blocker': { emoji: '🔁', name: 'Recurring Blocker' },
  'chronic-scope-injection': { emoji: '💉', name: 'Scope Injection' },
  'retro-not-followed': { emoji: '📋', name: 'Retro Missed' },
  'velocity-decay': { emoji: '📉', name: 'Velocity Decay' },
  'bottleneck-person': { emoji: '⚠️', name: 'Bottleneck' },
  'carry-over-cascade': { emoji: '📦', name: 'Carry-Over' },
  'late-completion-clustering': { emoji: '🌙', name: 'Late Completion' },
  'dependency-concentration': { emoji: '🕸️', name: 'Dependency Concentration' },
}

export function patternMeta(patternId: PatternType): PatternMeta {
  return PATTERN_META[patternId]
}

export interface SeverityStyle {
  color: string
  background: string
  label: string
}

export const SEVERITY_STYLES: Record<PatternSeverity, SeverityStyle> = {
  critical: { color: '#ae2e24', background: '#fdecea', label: 'Critical' },
  high: { color: '#b45309', background: '#fef3c7', label: 'High' },
  medium: { color: '#a16207', background: '#fef9c3', label: 'Medium' },
}

export function severityStyle(severity: PatternSeverity): SeverityStyle {
  return SEVERITY_STYLES[severity]
}

/** Health band color: green ≥70, yellow 40–69, red <40 (§6.2). */
export function healthBand(score: number): { band: 'good' | 'warn' | 'bad'; color: string } {
  if (score >= 70) return { band: 'good', color: '#1f8455' }
  if (score >= 40) return { band: 'warn', color: '#b45309' }
  return { band: 'bad', color: '#ae2e24' }
}

const PATTERN_TREND_ARROWS: Record<PatternTrend, string> = {
  worsening: '↓',
  new: '↑',
  stable: '→',
  improving: '↑',
}

export function patternTrendArrow(trend: PatternTrend): string {
  return PATTERN_TREND_ARROWS[trend]
}

export function healthTrendArrow(trend: 'improving' | 'declining' | 'stable'): string {
  if (trend === 'improving') return '↑'
  if (trend === 'declining') return '↓'
  return '→'
}

export type RetroStatus = 'Followed Through' | 'Violated' | 'Pending'

/**
 * Retro tracker status (§6.2): resolved → Followed Through; unresolved
 * while its pattern is still active → Violated; otherwise Pending.
 */
export function retroStatus(
  action: RetroAction,
  activePatternIds: ReadonlySet<PatternType>,
): RetroStatus {
  if (action.resolvedAt !== null) return 'Followed Through'
  if (action.patternId !== null && activePatternIds.has(action.patternId)) return 'Violated'
  return 'Pending'
}

export function formatTimestamp(iso: string): string {
  const date = new Date(iso)
  return Number.isFinite(date.getTime()) ? date.toLocaleString() : iso
}

/** Abbreviate a sprint name for chart axes: last two tokens max. */
export function abbreviateSprintName(name: string): string {
  const parts = name.trim().split(/\s+/).filter((part) => part.length > 0)
  return parts.slice(-2).join(' ')
}
