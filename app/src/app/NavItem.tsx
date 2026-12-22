import type { ReactNode } from 'react'
import { Link, useMatch, useMatches } from 'react-router-dom'
import { features, type FeatureDefinition } from './features'

/** The navigation entry the open page sits under, when the page names one (`under`). */
function useUnder(): string | undefined {
  const matches = useMatches()
  const open = matches.at(-1)?.id
  return open ? features.find(open)?.under : undefined
}

/**
 * One entry of the main navigation (header and phone tab bar): current on its own pages, and on
 * the pages that sit under it, such as Linked accounts under My plays.
 */
export function NavItem({ feature, className, children }: { feature: FeatureDefinition; className?: string; children: ReactNode }) {
  const own = useMatch({ path: feature.path, end: false })
  const under = useUnder()
  const current = Boolean(own) || under === feature.id
  return (
    <Link to={feature.path} className={className} aria-current={current ? 'page' : undefined}>
      {children}
    </Link>
  )
}
