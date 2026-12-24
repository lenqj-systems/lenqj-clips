import { duration, said, type Fact } from '../domain/format'
import type { Play } from '../domain/types'
import { cx } from './cx'
import { Facts } from './Facts'
import styles from './MediaCard.module.css'
import { Pill } from './Pill'
import { PlayFace } from './PlayFace'

interface PlayCardProps {
  play: Play
  /** Under the title, one at each end: "Round 17" and "AK-47". A narrow card shows the first. */
  facts: readonly Fact[]
  /**
   * `own` draws the off-white keyline (the foil one on the best play);
   * `none` is a play that is not the player's, like a teammate's.
   */
  frame?: 'own' | 'none'
  /** Its whole 16:9 frame: a play that stands alone, where there is room for it. */
  wide?: boolean
  onOpen: () => void
  className?: string
}

/** A play as a card, 9:16 unless said: the frame, its kind and length, its title. */
export function PlayCard({ play, facts, frame = 'own', wide = false, onOpen, className }: PlayCardProps) {
  const own = frame === 'own'
  const best = own && Boolean(play.best)
  return (
    <button
      type="button"
      className={cx(styles.card, wide && styles.large, className)}
      onClick={onOpen}
      aria-label={`Watch ${play.title}${best ? ', your best play' : ''}, ${said([...facts, duration(play.durationSec)])}`}
    >
      <PlayFace play={play} own={own} best={best} wide={wide} className={styles.lift}>
        {best && (
          <Pill tone="bone" className={styles.topLeft}>
            Best play
          </Pill>
        )}
      </PlayFace>
      <span className={styles.titleLine}>
        <span className={styles.title}>{play.title}</span>
      </span>
      <Facts facts={facts} layout="ends" className={styles.meta} />
    </button>
  )
}
