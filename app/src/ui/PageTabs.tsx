import { Link, useLocation } from 'react-router-dom'
import styles from './Choice.module.css'
import { cx } from './cx'

export interface PageTab {
  /** Its address. A page this build of the site does not have has none, and no tab. */
  to: string | undefined
  label: string
  count?: number | undefined
  /** Whether it is the page on screen, where the path alone does not say it: a tab kept in the query. */
  current?: boolean
}

/** An area's pages as tabs: links, the one on screen marked. A page on its own needs no tabs. */
export function PageTabs({ label, pages, className }: { label: string; pages: readonly PageTab[]; className?: string | undefined }) {
  const { pathname } = useLocation()
  const tabs = pages.flatMap(({ to, ...page }) => (to === undefined ? [] : [{ ...page, to }]))
  if (tabs.length < 2) return null
  return (
    <nav aria-label={label} className={cx(styles.tabs, tabs.length > 4 && styles.many, className)}>
      {tabs.map((tab) => (
        <Link key={tab.label} to={tab.to} aria-current={(tab.current ?? tab.to === pathname) ? 'page' : undefined} className={styles.tab}>
          {tab.label}
          {tab.count !== undefined && <span className={styles.count}>{tab.count}</span>}
        </Link>
      ))}
    </nav>
  )
}
