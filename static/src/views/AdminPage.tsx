import { useCallback, useEffect, useState } from 'react'

import {
  Badge,
  Button,
  EmptyState,
  Modal,
  Section,
  SectionMessage,
  Spinner,
  TextField,
} from '../components/ui.js'
import {
  clearAllData,
  configureTeam,
  getAdminState,
  listBoards,
  seedDemoData,
} from '../lib/api.js'
import { formatTimestamp } from '../lib/patternMeta.js'
import type { AdminBoardsResponse, AdminStateResponse } from '../lib/types.js'
import type { TeamConfig } from '@/types/index.js'

/**
 * Admin Page (§6.3): board discovery + per-team configuration, demo
 * controls, and scanner status. Lookback range follows the Zod schema
 * (4–12) where the spec text says 4–20.
 */

interface TeamDraft {
  sprintLookback: string
  velocityMetric: string
  retroPageId: string
  minSprintsForPattern: string
  criticalSprintRatio: string
  highSprintRatio: string
  lateCompletionThreshold: string
  lateWindowPercent: string
}

function draftFromConfig(config: TeamConfig | null): TeamDraft {
  return {
    sprintLookback: String(config?.sprintLookback ?? 8),
    velocityMetric: config?.velocityMetric ?? 'count',
    retroPageId: config?.retroPageId ?? '',
    minSprintsForPattern: String(config?.thresholds.minSprintsForPattern ?? 3),
    criticalSprintRatio: String(config?.thresholds.criticalSprintRatio ?? 0.75),
    highSprintRatio: String(config?.thresholds.highSprintRatio ?? 0.5),
    lateCompletionThreshold: String(config?.thresholds.lateCompletionThreshold ?? 0.6),
    lateWindowPercent: String(config?.thresholds.lateWindowPercent ?? 0.2),
  }
}

function num(value: string): number | undefined {
  const parsed = Number(value)
  return Number.isFinite(parsed) && value.trim() !== '' ? parsed : undefined
}

export function AdminPage(): React.JSX.Element {
  const [state, setState] = useState<AdminStateResponse | null>(null)
  const [boards, setBoards] = useState<AdminBoardsResponse['boards']>([])
  const [selectedBoards, setSelectedBoards] = useState<ReadonlySet<number>>(new Set())
  const [drafts, setDrafts] = useState<Record<string, TeamDraft>>({})
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [confirmClear, setConfirmClear] = useState(false)
  const [seeding, setSeeding] = useState(false)

  const refresh = useCallback(async () => {
    try {
      const next = await getAdminState()
      setState(next)
      setDrafts((current) => {
        const merged: Record<string, TeamDraft> = { ...current }
        for (const team of next.teams) {
          if (merged[team.teamId] === undefined) merged[team.teamId] = draftFromConfig(team.config)
        }
        return merged
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void refresh()
  }, [refresh])

  const run = async (action: () => Promise<void>): Promise<void> => {
    setBusy(true)
    setError(null)
    try {
      await action()
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setBusy(false)
    }
  }

  const onDiscover = (): void => {
    void run(async () => {
      const result = await listBoards()
      setBoards(result.boards)
    })
  }

  const onEnableSelected = (): void => {
    void run(async () => {
      for (const board of boards) {
        if (!selectedBoards.has(board.id)) continue
        await configureTeam({
          boardId: board.id,
          ...(board.projectKey !== null ? { projectKey: board.projectKey } : {}),
          config: {},
        })
      }
      setMessage(`Enabled ECHO monitoring on ${selectedBoards.size} board(s).`)
      await refresh()
    })
  }

  const onSaveTeam = (teamId: string, boardId: number): void => {
    const draft = drafts[teamId]
    if (draft === undefined) return
    void run(async () => {
      const config: Record<string, unknown> = {}
      const lookback = num(draft.sprintLookback)
      if (lookback !== undefined) config['sprintLookback'] = Math.trunc(lookback)
      config['velocityMetric'] = draft.velocityMetric
      config['retroPageId'] = draft.retroPageId.trim() === '' ? null : draft.retroPageId.trim()
      const thresholds: Record<string, unknown> = {}
      const minSprints = num(draft.minSprintsForPattern)
      if (minSprints !== undefined) thresholds['minSprintsForPattern'] = Math.trunc(minSprints)
      for (const key of [
        'criticalSprintRatio',
        'highSprintRatio',
        'lateCompletionThreshold',
        'lateWindowPercent',
      ] as const) {
        const value = num(draft[key])
        if (value !== undefined) thresholds[key] = value
      }
      config['thresholds'] = thresholds
      await configureTeam({ teamId, boardId, config })
      setMessage(`Saved configuration for ${teamId}.`)
      await refresh()
    })
  }

  const onSeed = (): void => {
    setSeeding(true)
    seedDemoData()
      .then((result) => {
        setMessage(
          result.success
            ? `Seeded ${result.teamsSeeded} team(s), ${result.sprintsSeeded} sprint(s), ${result.patternsGenerated} pattern(s).`
            : 'Seeding reported that no data was written.',
        )
        return refresh()
      })
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : String(err))
      })
      .finally(() => {
        setSeeding(false)
      })
  }

  const onClearAll = (): void => {
    void run(async () => {
      const result = await clearAllData()
      setConfirmClear(false)
      setMessage(`Cleared ${result.keysCleared} stored key(s).`)
      await refresh()
    })
  }

  if (loading && state === null) {
    return (
      <div className="echo-root">
        <Spinner label="Loading ECHO configuration…" />
      </div>
    )
  }

  const configuredBoardIds = new Set(
    (state?.teams ?? [])
      .map((team) => team.config?.boardId)
      .filter((boardId): boardId is number => boardId !== undefined),
  )
  const status = state?.scannerStatus ?? null

  return (
    <div className="echo-root">
      <h1>ECHO Configuration</h1>
      {error !== null && (
        <SectionMessage tone="error" title="Something went wrong">
          {error}
        </SectionMessage>
      )}
      {message !== null && (
        <SectionMessage tone="success" title={message} />
      )}

      <Section title="Team Discovery">
        <Button label="Discover My Boards" variant="primary" disabled={busy} onClick={onDiscover} />
        {boards.length === 0 ? (
          <div className="echo-muted" style={{ marginTop: 8 }}>
            No boards discovered yet — run discovery to list the boards you can access.
          </div>
        ) : (
          <div style={{ marginTop: 8 }}>
            {boards.map((board) => (
              <label key={board.id} className="echo-checkbox-row">
                <input
                  type="checkbox"
                  checked={selectedBoards.has(board.id)}
                  disabled={configuredBoardIds.has(board.id)}
                  onChange={(event) => {
                    setSelectedBoards((current) => {
                      const next = new Set(current)
                      if (event.target.checked) next.add(board.id)
                      else next.delete(board.id)
                      return next
                    })
                  }}
                />
                <span>
                  {board.name} ({board.projectKey ?? 'no project'})
                </span>
                {configuredBoardIds.has(board.id) && <Badge label="Monitoring" />}
              </label>
            ))}
            <div style={{ marginTop: 8 }}>
              <Button
                label="Enable Selected Boards"
                disabled={busy || selectedBoards.size === 0}
                onClick={onEnableSelected}
              />
            </div>
          </div>
        )}
      </Section>

      <Section title="Team Configuration">
        {(state?.teams ?? []).length === 0 ? (
          <EmptyState
            title="No teams configured"
            description="Discover and enable a board above to create a team configuration."
          />
        ) : (
          (state?.teams ?? []).map((team) => {
            const draft = drafts[team.teamId] ?? draftFromConfig(team.config)
            const setDraft = (patch: Partial<TeamDraft>): void => {
              setDrafts((current) => ({
                ...current,
                [team.teamId]: { ...(current[team.teamId] ?? draft), ...patch },
              }))
            }
            return (
              <div key={team.teamId} style={{ marginBottom: 20 }}>
                <h3 style={{ margin: '0 0 8px' }}>
                  {team.teamName}{' '}
                  <span className="echo-muted">({team.teamId})</span>{' '}
                  {team.config !== null && (
                    <Badge label={team.config.enabled ? 'Enabled' : 'Disabled'} />
                  )}
                </h3>
                <TextField
                  label="Sprint lookback (4–12)"
                  type="number"
                  min={4}
                  max={12}
                  step={1}
                  value={draft.sprintLookback}
                  onChange={(value) => {
                    setDraft({ sprintLookback: value })
                  }}
                />
                <label className="echo-field">
                  <span className="echo-field-label">Velocity metric</span>
                  <select
                    className="echo-input"
                    value={draft.velocityMetric}
                    onChange={(event) => {
                      setDraft({ velocityMetric: event.target.value })
                    }}
                  >
                    <option value="points">Story points</option>
                    <option value="count">Issue count</option>
                  </select>
                </label>
                <TextField
                  label="Retro Confluence page ID (optional)"
                  value={draft.retroPageId}
                  onChange={(value) => {
                    setDraft({ retroPageId: value })
                  }}
                  placeholder="e.g. 123456789"
                />
                <details className="echo-details">
                  <summary>Advanced: pattern thresholds</summary>
                  <TextField
                    label="Min sprints for pattern"
                    type="number"
                    step={1}
                    value={draft.minSprintsForPattern}
                    onChange={(value) => {
                      setDraft({ minSprintsForPattern: value })
                    }}
                  />
                  <TextField
                    label="Critical sprint ratio (0–1)"
                    type="number"
                    step={0.05}
                    value={draft.criticalSprintRatio}
                    onChange={(value) => {
                      setDraft({ criticalSprintRatio: value })
                    }}
                  />
                  <TextField
                    label="High sprint ratio (0–1)"
                    type="number"
                    step={0.05}
                    value={draft.highSprintRatio}
                    onChange={(value) => {
                      setDraft({ highSprintRatio: value })
                    }}
                  />
                  <TextField
                    label="Late completion threshold (0–1)"
                    type="number"
                    step={0.05}
                    value={draft.lateCompletionThreshold}
                    onChange={(value) => {
                      setDraft({ lateCompletionThreshold: value })
                    }}
                  />
                  <TextField
                    label="Late window percent (0–1)"
                    type="number"
                    step={0.05}
                    value={draft.lateWindowPercent}
                    onChange={(value) => {
                      setDraft({ lateWindowPercent: value })
                    }}
                  />
                </details>
                <Button
                  label="Save"
                  variant="primary"
                  disabled={busy || team.config === null}
                  onClick={() => {
                    if (team.config !== null) onSaveTeam(team.teamId, team.config.boardId)
                  }}
                />
              </div>
            )
          })
        )}
      </Section>

      <Section title="Demo Controls">
        {seeding ? (
          <Spinner label="Seeding demo data…" />
        ) : (
          <Button label="Seed Demo Data" disabled={busy} onClick={onSeed} />
        )}
        <Button
          label="Clear All Data"
          variant="danger"
          disabled={busy}
          onClick={() => {
            setConfirmClear(true)
          }}
        />
        <div className="echo-muted" style={{ marginTop: 6 }}>
          Seeding writes deterministic demo teams (Horizon Squad, Auth Squad, Falcon Squad)
          directly to storage — no Jira API calls. Re-seeding overwrites the demo data.
        </div>
      </Section>

      <Section title="Scanner Status">
        {status === null ? (
          <EmptyState
            title="Scanner has not run yet"
            description="The hourly sprint scanner writes its status here after its first run."
          />
        ) : (
          <table className="echo-table">
            <tbody>
              <tr>
                <td>Last run</td>
                <td>{formatTimestamp(status.lastRunAt)}</td>
              </tr>
              <tr>
                <td>Teams processed</td>
                <td>{status.teamsProcessed}</td>
              </tr>
              <tr>
                <td>Snapshots created last run</td>
                <td>{status.snapshotsCreated}</td>
              </tr>
              <tr>
                <td>Patterns detected last run</td>
                <td>{status.patternsDetected}</td>
              </tr>
            </tbody>
          </table>
        )}
      </Section>

      <Modal
        open={confirmClear}
        title="Clear all ECHO data?"
        onClose={() => {
          setConfirmClear(false)
        }}
        footer={
          <>
            <Button
              label="Cancel"
              onClick={() => {
                setConfirmClear(false)
              }}
            />
            <Button label="Clear Everything" variant="danger" disabled={busy} onClick={onClearAll} />
          </>
        }
      >
        <p>
          This permanently deletes every team config, snapshot, pattern, health score and the
          resolver index for this site. This cannot be undone.
        </p>
      </Modal>
    </div>
  )
}
