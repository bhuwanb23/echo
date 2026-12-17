import { Fragment, useCallback, useEffect, useState } from 'react'

import {
  Badge,
  Button,
  EmptyState,
  Modal,
  Section,
  SectionMessage,
  SelectField,
  Spinner,
  TextField,
} from '../components/ui.js'
import {
  addRetroAction,
  compareTeams,
  findResolverForPattern,
  getDashboard,
  linkRetroPage,
  openEchoRovo,
} from '../lib/api.js'
import {
  abbreviateSprintName,
  formatTimestamp,
  healthBand,
  healthTrendArrow,
  patternMeta,
  patternTrendArrow,
  retroStatus,
  severityStyle,
} from '../lib/patternMeta.js'
import type {
  CompareTeamsResponse,
  Dashboard,
  DashboardResponse,
  FindResolverResponse,
} from '../lib/types.js'
import type { DetectedPattern, PatternType } from '@/types/index.js'

type ModalKind =
  | { kind: 'none' }
  | { kind: 'details'; pattern: DetectedPattern }
  | { kind: 'resolver'; result: FindResolverResponse | null; error: string | null }
  | { kind: 'addRetro'; pattern: DetectedPattern }
  | { kind: 'linkRetro' }

function HealthWidget({ dashboard }: { dashboard: Dashboard }): React.JSX.Element {
  const score = dashboard.healthScore.score
  const band = healthBand(score)
  const arrow = healthTrendArrow(dashboard.trend)
  const delta =
    dashboard.previousScore === null
      ? 'first measurement'
      : score === dashboard.previousScore
        ? 'no change since last run'
        : `${score > dashboard.previousScore ? '+' : ''}${score - dashboard.previousScore} since last run`
  return (
    <Section title="Team Health">
      <div className="echo-inline-row">
        <span className="echo-health-score" style={{ color: band.color }}>
          {score}
        </span>
        <span>
          <span aria-hidden="true">{arrow}</span> {delta}
        </span>
        <span className="echo-muted">
          Last analyzed: {formatTimestamp(dashboard.healthScore.computedAt)}
        </span>
      </div>
    </Section>
  )
}

function VelocityChart({ dashboard }: { dashboard: Dashboard }): React.JSX.Element {
  const points = dashboard.velocity
  return (
    <Section title="Velocity Trend (completion rate, last 8 sprints)">
      {points.length === 0 ? (
        <EmptyState title="No sprint data yet" description="Run a snapshot to see velocity." />
      ) : (
        <>
          <div className="echo-chart" role="img" aria-label="Completion rate by sprint">
            {points.map((point) => (
              <div key={point.sprintId} className="echo-chart-bar-wrap">
                <div
                  className="echo-chart-bar"
                  style={{ height: `${Math.round(point.completionRate * 100)}%` }}
                />
              </div>
            ))}
          </div>
          <div className="echo-chart-labels">
            {points.map((point) => (
              <div key={point.sprintId} className="echo-chart-label">
                {abbreviateSprintName(point.sprintName)}
                <br />
                {Math.round(point.completionRate * 100)}%
              </div>
            ))}
          </div>
        </>
      )}
    </Section>
  )
}

function ForecastPanel({ dashboard }: { dashboard: Dashboard }): React.JSX.Element {
  const forecast = dashboard.forecast
  return (
    <Section title="Sprint Forecast">
      <div className="echo-inline-row">
        <strong style={{ fontSize: 24 }}>
          {Math.round(forecast.predictedCompletionRate)}% predicted completion
        </strong>
        <Badge label={forecast.confidence} />
      </div>
      {forecast.riskFactors.length > 0 && (
        <ul>
          {forecast.riskFactors.map((factor) => (
            <li key={factor}>{factor}</li>
          ))}
        </ul>
      )}
    </Section>
  )
}

export function ProjectPage({
  projectKey,
}: {
  projectKey: string | null
}): React.JSX.Element {
  const [data, setData] = useState<DashboardResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [teamOverride, setTeamOverride] = useState<string | null>(null)
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(new Set())
  const [modal, setModal] = useState<ModalKind>({ kind: 'none' })
  const [retroText, setRetroText] = useState('')
  const [pageId, setPageId] = useState('')
  const [compareSelection, setCompareSelection] = useState<string[]>([])
  const [comparison, setComparison] = useState<CompareTeamsResponse | null>(null)
  const [busy, setBusy] = useState(false)

  const load = useCallback(
    async (override: string | null) => {
      setLoading(true)
      setError(null)
      try {
        const input: { projectKey?: string; teamId?: string } = {}
        if (override !== null) input.teamId = override
        else if (projectKey !== null) input.projectKey = projectKey
        setData(await getDashboard(input))
      } catch (err) {
        setError(err instanceof Error ? err.message : String(err))
      } finally {
        setLoading(false)
      }
    },
    [projectKey],
  )

  useEffect(() => {
    void load(teamOverride)
  }, [load, teamOverride])

  if (loading && data === null) {
    return (
      <div className="echo-root">
        <Spinner label="Loading ECHO dashboard…" />
      </div>
    )
  }

  if (error !== null) {
    return (
      <div className="echo-root">
        <SectionMessage tone="error" title="Could not load the ECHO dashboard">
          {error}
        </SectionMessage>
      </div>
    )
  }

  const teams = data?.teams ?? []
  const dashboard = data?.dashboard ?? null

  const teamSwitcher = teams.length > 0 && (
    <div style={{ marginBottom: 16, maxWidth: 360 }}>
      <SelectField
        label="Team"
        value={teamOverride ?? data?.teamId ?? ''}
        options={teams.map((team) => ({ value: team.teamId, label: team.teamName }))}
        onChange={(value) => {
          setTeamOverride(value)
        }}
      />
    </div>
  )

  if (dashboard === null) {
    return (
      <div className="echo-root">
        <h1>ECHO Patterns</h1>
        {teamSwitcher}
        <EmptyState
          title="No ECHO team matches this project yet"
          description="Pick a configured team above, or set one up in the ECHO admin page."
        />
      </div>
    )
  }

  const teamId = dashboard.config.teamId
  const activePatterns = dashboard.patterns.filter((pattern) => pattern.active)
  const activeIds = new Set(activePatterns.map((pattern) => pattern.patternId))
  const latestSprintId = dashboard.velocity[dashboard.velocity.length - 1]?.sprintId ?? ''

  const toggleExpanded = (patternId: PatternType): void => {
    setExpanded((current) => {
      const next = new Set(current)
      if (next.has(patternId)) next.delete(patternId)
      else next.add(patternId)
      return next
    })
  }

  const onFindResolver = (pattern: DetectedPattern): void => {
    setModal({ kind: 'resolver', result: null, error: null })
    findResolverForPattern({ teamId, patternId: pattern.patternId })
      .then((result) => {
        setModal({ kind: 'resolver', result, error: null })
      })
      .catch((err: unknown) => {
        setModal({
          kind: 'resolver',
          result: null,
          error: err instanceof Error ? err.message : String(err),
        })
      })
  }

  const onSubmitRetro = (): void => {
    if (modal.kind !== 'addRetro' || retroText.trim() === '') return
    setBusy(true)
    addRetroAction({
      teamId,
      sprintId: latestSprintId,
      patternId: modal.pattern.patternId,
      actionText: retroText.trim(),
    })
      .then(() => {
        setRetroText('')
        setModal({ kind: 'none' })
        return load(teamOverride)
      })
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : String(err))
      })
      .finally(() => {
        setBusy(false)
      })
  }

  const onLinkRetro = (): void => {
    if (pageId.trim() === '') return
    setBusy(true)
    linkRetroPage({ teamId, sprintId: latestSprintId, pageId: pageId.trim() })
      .then(() => {
        setPageId('')
        setModal({ kind: 'none' })
        return load(teamOverride)
      })
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : String(err))
      })
      .finally(() => {
        setBusy(false)
      })
  }

  const onCompare = (): void => {
    if (compareSelection.length === 0) return
    setBusy(true)
    compareTeams(compareSelection)
      .then((result) => {
        setComparison(result)
      })
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : String(err))
      })
      .finally(() => {
        setBusy(false)
      })
  }

  return (
    <div className="echo-root">
      <h1>ECHO Patterns</h1>
      {teamSwitcher}
      {loading && <Spinner label="Refreshing…" />}

      {dashboard.notification !== null && (
        <SectionMessage tone="info" title="Latest finding from the sprint scanner">
          {dashboard.notification.message}{' '}
          <button
            type="button"
            className="echo-link"
            onClick={() => {
              void openEchoRovo(dashboard.notification?.message ?? '')
            }}
          >
            Open in Rovo
          </button>
        </SectionMessage>
      )}

      <HealthWidget dashboard={dashboard} />

      <Section title="Active Patterns">
        {activePatterns.length === 0 ? (
          <EmptyState title="No active patterns" description="This team is running clean." />
        ) : (
          <table className="echo-table">
            <thead>
              <tr>
                <th>Severity</th>
                <th>Pattern</th>
                <th>Trend</th>
                <th>Sprints Affected</th>
                <th>Top Evidence</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {activePatterns.map((pattern) => {
                const meta = patternMeta(pattern.patternId)
                const sev = severityStyle(pattern.severity)
                const isExpanded = expanded.has(pattern.patternId)
                return (
                  <Fragment key={pattern.patternId}>
                    <tr
                      className="echo-table-row-clickable"
                      onClick={() => {
                        toggleExpanded(pattern.patternId)
                      }}
                    >
                      <td>
                        <Badge label={sev.label} color={sev.color} background={sev.background} />
                      </td>
                      <td>
                        {meta.emoji} {meta.name}
                      </td>
                      <td>
                        {patternTrendArrow(pattern.trend)} {pattern.trend}
                      </td>
                      <td>
                        {pattern.sprintCount} of {pattern.windowCount}
                      </td>
                      <td>{pattern.evidence[0]?.detail ?? '—'}</td>
                      <td
                        onClick={(event) => {
                          event.stopPropagation()
                        }}
                      >
                        <Button
                          label="Details"
                          onClick={() => {
                            setModal({ kind: 'details', pattern })
                          }}
                        />
                        {pattern.patternId === 'recurring-external-blocker' && (
                          <Button
                            label="Find Resolver"
                            onClick={() => {
                              onFindResolver(pattern)
                            }}
                          />
                        )}
                        <Button
                          label="Add Retro Action"
                          onClick={() => {
                            setModal({ kind: 'addRetro', pattern })
                          }}
                        />
                      </td>
                    </tr>
                    {isExpanded && (
                      <tr key={`${pattern.patternId}-evidence`}>
                        <td colSpan={6}>
                          <ul>
                            {pattern.evidence.map((item, index) => (
                              <li key={`${item.sprintId}-${index}`}>
                                <strong>{item.sprintName}</strong>: {item.detail}
                                {item.metric !== null && ` (metric: ${item.metric})`}
                              </li>
                            ))}
                          </ul>
                          <div>{pattern.suggestedAction}</div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                )
              })}
            </tbody>
          </table>
        )}
      </Section>

      <VelocityChart dashboard={dashboard} />
      <ForecastPanel dashboard={dashboard} />

      <Section title="Retro Actions">
        {dashboard.retroActions.length === 0 ? (
          <EmptyState title="No retro actions tracked yet" />
        ) : (
          <table className="echo-table">
            <thead>
              <tr>
                <th>Sprint Added</th>
                <th>Pattern</th>
                <th>Action Text</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {dashboard.retroActions.map((action, index) => (
                <tr key={`${action.sprintId}-${index}`}>
                  <td>{action.sprintId}</td>
                  <td>
                    {action.patternId !== null
                      ? `${patternMeta(action.patternId).emoji} ${patternMeta(action.patternId).name}`
                      : '—'}
                  </td>
                  <td>{action.actionText}</td>
                  <td>{retroStatus(action, activeIds)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <div style={{ marginTop: 10 }}>
          <Button
            label="Link Retro Page"
            onClick={() => {
              setModal({ kind: 'linkRetro' })
            }}
          />
        </div>
      </Section>

      <Section title="Compare Teams">
        <p className="echo-muted">
          Pick up to 5 teams. Results are sorted worst-first by health score.
        </p>
        {teams.map((team) => (
          <label key={team.teamId} className="echo-checkbox-row">
            <input
              type="checkbox"
              checked={compareSelection.includes(team.teamId)}
              onChange={(event) => {
                setCompareSelection((current) =>
                  event.target.checked
                    ? [...current, team.teamId]
                    : current.filter((id) => id !== team.teamId),
                )
              }}
            />
            {team.teamName} ({team.teamId})
          </label>
        ))}
        <div style={{ marginTop: 8 }}>
          <Button label="Compare" variant="primary" disabled={busy} onClick={onCompare} />
        </div>
        {comparison !== null && comparison.comparison.length > 0 && (
          <table className="echo-table" style={{ marginTop: 12 }}>
            <thead>
              <tr>
                <th>Team</th>
                <th>Health</th>
                <th>Active Patterns</th>
                <th>Top Pattern</th>
              </tr>
            </thead>
            <tbody>
              {comparison.comparison.map((row) => (
                <tr key={row.teamId}>
                  <td>{row.teamName}</td>
                  <td style={{ color: healthBand(row.healthScore).color, fontWeight: 600 }}>
                    {row.healthScore}
                  </td>
                  <td>{row.patternCount}</td>
                  <td>
                    {row.topPattern !== null
                      ? `${patternMeta(row.topPattern).emoji} ${patternMeta(row.topPattern).name}`
                      : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Section>

      <Modal
        open={modal.kind === 'details'}
        title={modal.kind === 'details' ? patternMeta(modal.pattern.patternId).name : ''}
        onClose={() => {
          setModal({ kind: 'none' })
        }}
        footer={
          modal.kind === 'details' ? (
            <Button
              label="Close"
              onClick={() => {
                setModal({ kind: 'none' })
              }}
            />
          ) : undefined
        }
      >
        {modal.kind === 'details' && (
          <div>
            <p>{modal.pattern.description}</p>
            <p>
              <strong>Suggested action:</strong> {modal.pattern.suggestedAction}
            </p>
            <ul>
              {modal.pattern.evidence.map((item, index) => (
                <li key={`${item.sprintId}-${index}`}>
                  <strong>{item.sprintName}</strong>: {item.detail}
                  {item.metric !== null && ` (metric: ${item.metric})`}
                </li>
              ))}
            </ul>
          </div>
        )}
      </Modal>

      <Modal
        open={modal.kind === 'resolver'}
        title="Suggested Resolvers"
        onClose={() => {
          setModal({ kind: 'none' })
        }}
      >
        {modal.kind === 'resolver' && modal.result === null && modal.error === null && (
          <Spinner label="Matching resolvers…" />
        )}
        {modal.kind === 'resolver' && modal.error !== null && (
          <SectionMessage tone="error" title="Resolver lookup failed">
            {modal.error}
          </SectionMessage>
        )}
        {modal.kind === 'resolver' && modal.result !== null && (
          <div>
            <p className="echo-muted">
              {modal.result.matchStrategy === 'fallback'
                ? 'No scored matches — fastest resolvers overall:'
                : 'Scored matches for this blocker:'}
            </p>
            <table className="echo-table">
              <thead>
                <tr>
                  <th>Resolver</th>
                  <th>Team</th>
                  <th>Score</th>
                </tr>
              </thead>
              <tbody>
                {modal.result.resolvers.map((match) => (
                  <tr key={match.record.accountId}>
                    <td>{match.record.displayName}</td>
                    <td>{match.record.teamName}</td>
                    <td>{match.score}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Modal>

      <Modal
        open={modal.kind === 'addRetro'}
        title="Add Retro Action"
        onClose={() => {
          setModal({ kind: 'none' })
        }}
        footer={
          <>
            <Button
              label="Cancel"
              onClick={() => {
                setModal({ kind: 'none' })
              }}
            />
            <Button label="Add" variant="primary" disabled={busy} onClick={onSubmitRetro} />
          </>
        }
      >
        <TextField
          label="Action text"
          value={retroText}
          onChange={setRetroText}
          placeholder="e.g. Pin the API schema before sprint start"
        />
      </Modal>

      <Modal
        open={modal.kind === 'linkRetro'}
        title="Link Retro Page"
        onClose={() => {
          setModal({ kind: 'none' })
        }}
        footer={
          <>
            <Button
              label="Cancel"
              onClick={() => {
                setModal({ kind: 'none' })
              }}
            />
            <Button label="Link Page" variant="primary" disabled={busy} onClick={onLinkRetro} />
          </>
        }
      >
        <TextField
          label="Confluence page ID"
          value={pageId}
          onChange={setPageId}
          placeholder="e.g. 123456789"
        />
        <p className="echo-muted">
          ECHO parses action-item tables from the page and tracks them under this team.
        </p>
      </Modal>
    </div>
  )
}
