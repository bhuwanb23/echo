import { useEffect, useState } from 'react'

import { SectionMessage } from './components/ui.js'
import { fetchForgeContext } from './lib/api.js'
import { parseContext, routeFor } from './lib/context.js'
import type { ParsedContext } from './lib/context.js'
import { AdminPage } from './views/AdminPage.js'
import { IssuePanel } from './views/IssuePanel.js'
import { ProjectPage } from './views/ProjectPage.js'

/**
 * Single Custom UI app for all three ECHO surfaces (Phase 6). The bridge
 * context decides the route; while it loads we render nothing (the Issue
 * Panel must stay invisible until it knows there is something to show).
 */
export function App(): React.JSX.Element | null {
  const [context, setContext] = useState<ParsedContext | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    fetchForgeContext()
      .then((raw) => {
        if (!cancelled) setContext(parseContext(raw))
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof Error ? err.message : String(err))
      })
    return () => {
      cancelled = true
    }
  }, [])

  if (error !== null) {
    return (
      <div className="echo-root">
        <SectionMessage tone="error" title="ECHO could not start">
          {error}
        </SectionMessage>
      </div>
    )
  }

  if (context === null) return null

  switch (routeFor(context)) {
    case 'issue':
      return <IssuePanel issueKey={context.issueKey} />
    case 'admin':
      return <AdminPage />
    case 'project':
      return <ProjectPage projectKey={context.projectKey} />
    default:
      return (
        <div className="echo-root">
          <SectionMessage tone="warning" title="Unknown ECHO surface">
            This panel was loaded outside a recognised ECHO module.
          </SectionMessage>
        </div>
      )
  }
}
