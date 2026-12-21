import type { CSSProperties, ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type { Library, Play, Player } from '../../../domain/types'
import { cx } from '../../../ui/cx'
import { Icon } from '../../../ui/Icon'
import { PlayCard } from '../../../ui/PlayCard'
import { useViewer } from '../../../viewer/context'
import { playItem } from '../../../viewer/items'
import styles from './PlayGrid.module.css'

interface PlayGridProps {
  plays: readonly Play[]
  library: Library
  player: Player
  /** The line under each card: "Inferno 13–7 · 5 Dec", "Round 1 · USP-S". */
  meta: (play: Play) => string
  label: string
  /** Cards in a row on a computer. */
  columns?: number
}

/** The player's plays as cards; each opens the player on it, and the arrows go through the rest of these. */
export function PlayGrid({ plays, library, player, meta, label, columns = 6 }: PlayGridProps) {
  const viewer = useViewer()
  const matchOf = (play: Play) => library.matches.find((match) => match.id === play.matchId)
  const items = plays.map((play) => playItem(play, matchOf(play), player))
  return (
    <ul aria-label={label} className={cx(styles.grid, columns > 6 && styles.tight)} style={{ '--columns': columns } as CSSProperties}>
      {plays.map((play, index) => (
        <li key={play.id}>
          <PlayCard play={play} meta={meta(play)} onOpen={() => viewer.open(items, index)} />
        </li>
      ))}
    </ul>
  )
}

/** "All plays →": where a section continues. */
export function MoreLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link to={to} className={styles.more}>
      {children}
      <Icon name="arrow" size={16} />
    </Link>
  )
}

/** A section title with a quiet line beside it: "Your fastest · Plays where you reacted quickest". */
export function TitleLine({ id, title, line }: { id: string; title: string; line?: string }) {
  return (
    <div className={styles.lead}>
      <h2 id={id} className="t-title">
        {title}
      </h2>
      {line && <span className="num">{line}</span>}
    </div>
  )
}
