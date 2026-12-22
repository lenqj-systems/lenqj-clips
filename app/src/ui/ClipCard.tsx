import type { CSSProperties } from 'react'
import { duration, said, type Fact } from '../domain/format'
import type { Clip } from '../domain/types'
import { cx } from './cx'
import { Facts } from './Facts'
import styles from './MediaCard.module.css'
import { Pill } from './Pill'
import { Frame, Picture } from './Picture'
import { usePhone } from './useMediaQuery'

interface ClipCardProps {
  clip: Clip
  /** Its place in a ranking, shown before the title. */
  rank?: number
  /** Under the title, one at each end: "2.4M views" and "Nuke". A tall card on a phone has room for the first. */
  facts: readonly Fact[]
  /** "tall" for 9:16 trending clips; "wide" for 16:9 videos. */
  shape?: 'tall' | 'wide'
  isNew?: boolean
  /** A word on the picture's top left that sets it apart: "Ace of the week", "You". Wins over New. */
  badge?: string
  /** The player's own clip: the off-white keyline, as on their plays. */
  own?: boolean
  /** The creator's name on the picture; left out on the creator's own page. */
  byline?: boolean
  /** Cut a long title after this many lines, in narrow grids. */
  titleLines?: number
  onOpen: () => void
  className?: string
}

/** A clip as a card: someone else's carries no keyline and their name on the picture; the player's own carries the keyline. */
export function ClipCard({
  clip,
  rank,
  facts,
  shape = 'tall',
  isNew = false,
  badge,
  own = false,
  byline = true,
  titleLines,
  onOpen,
  className,
}: ClipCardProps) {
  const phone = usePhone()
  const length = duration(clip.durationSec)
  const tall = shape === 'tall'
  const mark = badge ?? (isNew ? 'New' : undefined)
  const shown = tall && phone ? facts.slice(0, 1) : facts
  // On a phone a badge needs the whole top of a tall card: the length gives way.
  const showLength = !(tall && phone && badge)
  const clamp: CSSProperties | undefined = titleLines
    ? { display: '-webkit-box', WebkitLineClamp: titleLines, WebkitBoxOrient: 'vertical', overflow: 'hidden' }
    : undefined
  return (
    <button
      type="button"
      className={cx(styles.card, styles.large, className)}
      onClick={onOpen}
      aria-label={`Watch ${clip.title}${own ? ', yours' : ` by ${clip.creator.name}`}, ${said([...facts, length])}`}
    >
      <span className={cx(styles.lift, own && styles.keyline)}>
        <Frame ratio={tall ? '9 / 16' : '16 / 9'} radius={own ? 11 : tall ? 'var(--r-frame)' : 'var(--r-row)'}>
          <Picture picture={clip.picture} alt="" />
          {tall && <span aria-hidden="true" className={styles.shade} />}
          {mark && (
            <Pill tone="bone" className={styles.topLeft}>
              {mark}
            </Pill>
          )}
          {showLength && (
            <Pill numeric className={tall ? styles.topRight : styles.bottomRight}>
              {length}
            </Pill>
          )}
          {tall && byline && !own && (
            <Pill size="lg" className={styles.bottomLeft}>
              {clip.creator.name}
            </Pill>
          )}
        </Frame>
      </span>
      {rank === undefined ? (
        <span className={styles.text}>
          <span className={styles.title} style={clamp}>
            {clip.title}
          </span>
          <Facts facts={shown} layout="ends" className={styles.meta} />
        </span>
      ) : (
        <span className={styles.ranked}>
          <span aria-hidden="true" className={cx(styles.rank, 'num')}>
            {rank}
          </span>
          <span className={styles.title} style={clamp}>
            {clip.title}
          </span>
          <span />
          <Facts facts={shown} layout="ends" className={styles.meta} />
        </span>
      )}
    </button>
  )
}
