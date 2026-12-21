import { Link } from 'react-router-dom'
import { pathTo } from '../../../app/features'
import styles from './head.module.css'

export type TeamView = 'overview' | 'stats'

/** The team's two pages, as tabs: each is its own address. */
export function TeamNav({ current }: { current: TeamView }) {
  const items: { id: TeamView; label: string; to: string }[] = [
    { id: 'overview', label: 'Overview', to: pathTo('team') ?? '/team' },
    { id: 'stats', label: 'Stats', to: pathTo('team-stats') ?? '/team/stats' },
  ]
  return (
    <nav aria-label="Team" className={styles.nav}>
      {items.map((item) => (
        <Link key={item.id} to={item.to} className={styles.navLink} aria-current={item.id === current ? 'page' : undefined}>
          {item.label}
        </Link>
      ))}
    </nav>
  )
}
