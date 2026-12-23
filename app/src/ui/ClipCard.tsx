import type { CSSProperties } from 'react'
import { duration, said, type Fact } from '../domain/format'
import type { Clip } from '../domain/types'
import { cx } from './cx'
import { Facts } from './Facts'
import styles from './MediaCard.module.css'
import { Pill } from './Pill'
import { Frame, Picture } from './Picture'

interface ClipCardProps {
  clip: Clip
  /** Its place in a ranking, shown before the title. */
  rank?: number
  /** Under the title, one at each end: "2.4M views" and "Nuke". A narrow card has room for the first. */
  facts: readonly Fact[]
  /** "tall" for 9:16 trending clips; "wide" for 16:9 videos. */
  shape?: 'tall' | 'wide'
  isNew?: boolean
  /** A short word on the picture's top left that sets it apart: "You". */
  badge?: string
  /** What it won: "Clutch of the week". It has the top of the picture to itself. */
  award?: string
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
  award,
  own = false,
  byline = true,
  titleLines,
  onOpen,
  className,
}: ClipCardProps) {
  const length = duration(clip.durationSec)
  const tall = shape === 'tall'
  const mark = award ?? badge ?? (isNew ? 'New' : undefined)
  const name = tall && byline && !own ? <span className={styles.clip}>{clip.creator.name}</span> : undefined
  const clamp: CSSProperties | undefined = titleLines
    ? { display: '-webkit-box', WebkitLineClamp: titleLines, WebkitBoxOrient: 'vertical', overflow: 'hidden' }
    : undefined
  return (
    <button
      type="button"
      className={cx(styles.card, styles.large, rank !== undefined && styles.ranked, className)}
      onClick={onOpen}
      aria-label={`Watch ${clip.title}${own ? ', yours' : ` by ${clip.creator.name}`}, ${said([...facts, length])}`}
    >
      <span className={cx(own && styles.keyline, styles.shape, styles.lift)} style={{ aspectRatio: tall ? '9 / 16' : '16 / 9' }}>
        <Frame radius={own ? undefined : tall ? 'var(--r-frame)' : 'var(--r-row)'} className={styles.face}>
          <Picture picture={clip.picture} alt="" />
          {tall && <span aria-hidden="true" className={styles.shade} />}
          {mark && (
            <Pill tone="bone" className={styles.topLeft}>
              {mark}
            </Pill>
          )}
          {tall && award ? (
            <span className={styles.pillRow}>
              {name && <Pill className={styles.kind}>{name}</Pill>}
              <Pill numeric className={styles.length}>
                {length}
              </Pill>
            </span>
          ) : (
            <>
              <Pill numeric className={tall ? styles.topRight : styles.bottomRight}>
                {length}
              </Pill>
              {name && (
                <Pill size="lg" className={styles.bottomLeft}>
                  {name}
                </Pill>
              )}
            </>
          )}
        </Frame>
      </span>
      <span className={styles.titleLine}>
        {rank !== undefined && (
          <span aria-hidden="true" className={cx(styles.rank, 'num')}>
            {rank}
          </span>
        )}
        <span className={styles.title} style={clamp}>
          {clip.title}
        </span>
      </span>
      <Facts facts={facts} layout="ends" className={styles.meta} />
    </button>
  )
}
