import type { ReactNode } from 'react'
import { pathTo } from '../../app/features'
import { useSessionState } from '../../app/session'
import { useUpload } from '../../app/upload'
import { usePageTitle } from '../../app/usePageTitle'
import { useLibrary } from '../../data/hooks'
import { count, shortDate } from '../../domain/format'
import { DropZone } from '../../parts/DropZone'
import { useFileDrop } from '../../parts/useFileDrop'
import { cx } from '../../ui/cx'
import { PageHead } from '../../ui/PageHead'
import { PageTabs } from '../../ui/PageTabs'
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
  /** The browser tab's title: "Stats", "Aim". */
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
  const days = [...new Set([matches.at(-1), matches[0]].flatMap((match) => (match ? shortDate(match.playedOn) : [])))]
  const span =
    matches.length > 0
      ? `${count(matches.length, 'match', 'matches')} ${days.length > 1 ? `from ${days.join(' to ')}` : `on ${days.join('')}`}`
      : undefined

  return (
    <div className={cx('page', styles.root)}>
      <PageHead
        title={player.name}
        mark={<Avatar name={player.name} picture={player.avatar} size={phone ? 56 : 72} radius={phone ? 15 : 18} className={styles.portrait} />}
      >
        {span && <p className="num">{span}</p>}
      </PageHead>
      <PageTabs label="Stats" pages={VIEWS.map(({ id, label }) => ({ to: pathTo(id), label }))} />
      <div className={styles.body}>{children}</div>
    </div>
  )
}

/** A line in place of a view that has nothing to show, or did not load. */
export function StatsQuiet({ children }: { children: ReactNode }) {
  return <p className={styles.quiet}>{children}</p>
}

/** Before the first demo: the one thing to do. */
export function StatsEmpty() {
  const { upload } = useUpload()
  return <DropZone dragging={useFileDrop(upload)} first="Your stats come with it." />
}
