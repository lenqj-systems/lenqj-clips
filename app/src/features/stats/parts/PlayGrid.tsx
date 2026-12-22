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
  /** Under each card, the one that matters most first: "Inferno 13–7" and "5 Dec", "Round 1" and "USP-S". */
  facts: (play: Play) => readonly string[]
  label: string
  /** Cards in a row on a computer. */
  columns?: number
}

/** The player's plays as cards; each opens the player on it, and the arrows go through the rest of these. */
export function PlayGrid({ plays, library, player, facts, label, columns = 6 }: PlayGridProps) {
  const viewer = useViewer()
  const matchOf = (play: Play) => library.matches.find((match) => match.id === play.matchId)
  const items = plays.map((play) => playItem(play, matchOf(play), player))
  return (
    <ul aria-label={label} className={cx(styles.grid, columns > 6 && styles.tight)} style={{ '--columns': columns } as CSSProperties}>
      {plays.map((play, index) => (
        <li key={play.id}>
          <PlayCard play={play} facts={facts(play)} onOpen={() => viewer.open(items, index)} />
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

/** A section's title with a quiet line beside it: a sentence, or the figures of what the section is about. */
export function TitleLine({ id, title, children }: { id: string; title: string; children?: ReactNode }) {
  return (
    <div className={styles.lead}>
      <h2 id={id} className="t-title">
        {title}
      </h2>
      {children && <div className={styles.leadLine}>{children}</div>}
    </div>
  )
}
