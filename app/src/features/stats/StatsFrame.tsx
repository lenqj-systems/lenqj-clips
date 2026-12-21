import type { ReactNode } from 'react'
import { NavLink } from 'react-router-dom'
import { pathTo } from '../../app/features'
import { useSessionState } from '../../app/session'
import { useUpload } from '../../app/upload'
import { usePageTitle } from '../../app/usePageTitle'
import { useLibrary } from '../../data/hooks'
import { count, shortDate } from '../../domain/format'
import { Button } from '../../ui/Button'
import { cx } from '../../ui/cx'
import { Avatar } from '../../ui/Picture'
import { usePhone } from '../../ui/useMediaQuery'
import styles from './StatsFrame.module.css'
import { useStatsGame, useStatsOverview } from './useStats'

/** The four views of Stats, in the order of their tabs. */
const VIEWS = [
  { id: 'stats', label: 'Overview' },
  { id: 'stats-aim', label: 'Aim' },
  { id: 'stats-positions', label: 'Positions' },
  { id: 'stats-friends', label: 'Friends' },
] as const

interface StatsFrameProps {
  /** The browser tab's title: "Stats", "Stats · Aim". */
  title: string
  children: ReactNode
}

/** The player's head and the four views of Stats around one of them. */
export function StatsFrame({ title, children }: StatsFrameProps) {
  usePageTitle(title)
  const { session } = useSessionState()
  const phone = usePhone()
  const game = useStatsGame()
  const overview = useStatsOverview(game)
  const library = useLibrary()
  if (!session) return null

  const player = session.player
  const matches = (overview.data?.matchIds ?? []).flatMap((id) => library.data?.matches.find((m) => m.id === id) ?? [])
  const newest = matches[0]
  const oldest = matches.at(-1)
  const span =
    newest && oldest ? `${count(matches.length, 'match', 'matches')} · ${shortDate(oldest.playedOn)} to ${shortDate(newest.playedOn)}` : undefined

  return (
    <div className={cx('page', styles.root)}>
      <header className={styles.head}>
        <Avatar name={player.name} picture={player.avatar} size={phone ? 56 : 72} radius={phone ? 15 : 18} className={styles.portrait} />
        <div>
          <h1 className={styles.name}>{player.name}</h1>
          {span && <p className={cx(styles.span, 'num')}>{span}</p>}
        </div>
      </header>
      <nav aria-label="Stats" className={styles.tabs}>
        {VIEWS.map((view) => {
          const to = pathTo(view.id)
          return (
            to && (
              <NavLink key={view.id} to={to} end className={styles.tab}>
                {view.label}
              </NavLink>
            )
          )
        })}
      </nav>
      <div className={styles.body}>{children}</div>
    </div>
  )
}

/** A line in place of a view that has nothing to show, or did not load. */
export function StatsQuiet({ children }: { children: ReactNode }) {
  return <p className={styles.quiet}>{children}</p>
}

/** Before the first demo: the one thing to do, and its button. */
export function StatsEmpty({ children = 'Your stats show up after your first demo.' }: { children?: ReactNode }) {
  const upload = useUpload()
  return (
    <div className={styles.empty}>
      <p className="soft">{children}</p>
      <Button variant="next" icon="upload" onClick={upload.pick}>
        Upload a demo
      </Button>
    </div>
  )
}
