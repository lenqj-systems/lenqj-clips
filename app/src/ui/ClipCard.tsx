import { duration } from '../domain/format'
import type { Clip } from '../domain/types'
import { cx } from './cx'
import styles from './MediaCard.module.css'
import { Pill } from './Pill'
import { Frame, Picture } from './Picture'

interface ClipCardProps {
  clip: Clip
  /** Its place in a ranking, shown before the title. */
  rank?: number
  /** "2.4M views · Nuke". */
  line: string
  /** "tall" for 9:16 trending clips; "wide" for 16:9 videos. */
  shape?: 'tall' | 'wide'
  isNew?: boolean
  onOpen: () => void
  className?: string
}

/** Someone else's clip: no keyline, the creator's name on the picture. */
export function ClipCard({ clip, rank, line, shape = 'tall', isNew = false, onOpen, className }: ClipCardProps) {
  const length = duration(clip.durationSec)
  const tall = shape === 'tall'
  return (
    <button
      type="button"
      className={cx(styles.card, styles.large, className)}
      onClick={onOpen}
      aria-label={`Watch ${clip.title} by ${clip.creator.name}, ${line}, ${length}`}
    >
      <span className={styles.lift}>
        <Frame ratio={tall ? '9 / 16' : '16 / 9'} radius={tall ? 'var(--r-frame)' : 'var(--r-row)'}>
          <Picture picture={clip.picture} alt="" />
          {tall && <span aria-hidden="true" className={styles.shade} />}
          {isNew && (
            <Pill tone="bone" className={styles.topLeft}>
              New
            </Pill>
          )}
          <Pill numeric className={tall ? styles.topRight : styles.bottomRight}>
            {length}
          </Pill>
          {tall && (
            <Pill size="lg" className={styles.bottomLeft}>
              {clip.creator.name}
            </Pill>
          )}
        </Frame>
      </span>
      {rank === undefined ? (
        <span className={styles.text}>
          <span className={styles.title}>{clip.title}</span>
          <span className={styles.meta}>{line}</span>
        </span>
      ) : (
        <span className={styles.ranked}>
          <span aria-hidden="true" className={cx(styles.rank, 'num')}>
            {rank}
          </span>
          <span className={styles.title}>{clip.title}</span>
          <span />
          <span className={styles.meta}>{line}</span>
        </span>
      )}
    </button>
  )
}
