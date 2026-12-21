import { useId, type ReactNode } from 'react'
import { NavLink, useSearchParams } from 'react-router-dom'
import { pathTo } from '../../../app/features'
import { IconButton } from '../../../ui/Button'
import { cx } from '../../../ui/cx'
import { Icon } from '../../../ui/Icon'
import { SearchResults } from './SearchResults'
import styles from './CommunityFrame.module.css'

/** The Community pages, in the order of their tabs. */
const TABS = [
  { id: 'community', label: 'Discover' },
  { id: 'community-top', label: 'Top this week' },
  { id: 'community-challenge', label: 'Challenge' },
] as const

const QUERY = 'q'

/**
 * The top of every Community page: the title, the search and the tabs. While there is something in the
 * search, its results stand in for the page; the words are in the address, so Back clears them.
 */
export function CommunityFrame({ children }: { children: ReactNode }) {
  const [params, setParams] = useSearchParams()
  const query = params.get(QUERY) ?? ''
  const searching = query.trim().length > 0

  const setQuery = (value: string) => {
    setParams(
      (current) => {
        const next = new URLSearchParams(current)
        if (value) next.set(QUERY, value)
        else next.delete(QUERY)
        return next
      },
      { replace: true, preventScrollReset: true },
    )
  }

  return (
    <div className="page">
      <header className={styles.head}>
        <h1 className="t-headline">Community</h1>
        <Search value={query} onChange={setQuery} />
      </header>
      {searching ? (
        <SearchResults query={query.trim()} onClear={() => setQuery('')} />
      ) : (
        <>
          <nav aria-label="Community" className={styles.tabs}>
            {TABS.map((tab) => {
              const to = pathTo(tab.id)
              return to ? (
                <NavLink key={tab.id} to={to} end className={styles.tab}>
                  {tab.label}
                </NavLink>
              ) : null
            })}
          </nav>
          {children}
        </>
      )}
    </div>
  )
}

function Search({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const id = useId()
  return (
    <div role="search" className={styles.search}>
      <label htmlFor={id} className="visually-hidden">
        Search clips and players
      </label>
      <Icon name="search" size={18} className={styles.searchIcon} />
      <input
        id={id}
        className={cx(styles.input, value && styles.filled)}
        type="search"
        value={value}
        placeholder="Search clips and players"
        autoComplete="off"
        enterKeyHint="search"
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Escape' && value) {
            event.preventDefault()
            onChange('')
          }
        }}
      />
      {value && <IconButton icon="x" label="Clear the search" iconSize={16} className={styles.clear} onClick={() => onChange('')} />}
    </div>
  )
}
