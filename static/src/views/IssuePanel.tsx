import { useEffect, useState } from 'react'

import { Badge } from '../components/ui.js'
import { getIssueBadges, openEchoRovo } from '../lib/api.js'
import { patternMeta, severityStyle } from '../lib/patternMeta.js'
import type { IssueBadge } from '../lib/types.js'

/**
 * Issue Panel (§6.1): one badge per active pattern this issue belongs to.
 * Renders nothing while loading or when the issue is clean — no empty
 * state, no badge = clean panel.
 *
 * "View Pattern" opens the ECHO Rovo agent with a contextual prompt:
 * Custom UI context exposes the issue page URL but no reliable project-
 * page deep-link base, so the agent route is the dependable path.
 */
export function IssuePanel({ issueKey }: { issueKey: string | null }): React.JSX.Element | null {
  const [badges, setBadges] = useState<IssueBadge[]>([])
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    if (issueKey === null) {
      setLoaded(true)
      return
    }
    let cancelled = false
    getIssueBadges(issueKey)
      .then((response) => {
        if (!cancelled) {
          setBadges(response.badges)
          setLoaded(true)
        }
      })
      .catch(() => {
        if (!cancelled) setLoaded(true)
      })
    return () => {
      cancelled = true
    }
  }, [issueKey])

  if (!loaded || badges.length === 0) return null

  return (
    <div className="echo-issue-panel">
      {badges.map((badge) => {
        const meta = patternMeta(badge.patternId)
        const style = severityStyle(badge.severity)
        return (
          <div key={badge.patternId} className="echo-issue-badge-row">
            <Badge
              label={`${meta.emoji} ${meta.name}`}
              color={style.color}
              background={style.background}
            />
            <div className="echo-issue-badge-sub">
              Seen in {badge.sprintCount} of last {badge.windowCount} sprints —{' '}
              <button
                type="button"
                className="echo-link"
                onClick={() => {
                  void openEchoRovo(
                    `Show me the ${meta.name} pattern affecting issue ${issueKey ?? ''} — what is the evidence and what should we do?`,
                  )
                }}
              >
                View Pattern
              </button>
            </div>
          </div>
        )
      })}
    </div>
  )
}
