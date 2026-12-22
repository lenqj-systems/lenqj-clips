import { duration } from '../domain/format'
import type { Play } from '../domain/types'
import { cx } from './cx'
import styles from './MediaCard.module.css'
import { Pill } from './Pill'
import { Frame, Picture } from './Picture'

interface PlayCardProps {
  play: Play
  /** The line under the title: "Round 17 · AK-47". */
  meta: string
  /**
   * `own` draws the off-white keyline (the foil one on the best play);
   * `none` is a play that is not the player's, like a teammate's.
   */
  frame?: 'own' | 'none'
  onOpen: () => void
  className?: string
}

/** A play as a 9:16 card: the frame, its kind and length, its title. */
export function PlayCard({ play, meta, frame = 'own', onOpen, className }: PlayCardProps) {
  const own = frame === 'own'
  const best = own && play.best
  const length = duration(play.durationSec)
  return (
    <button
      type="button"
      className={cx(styles.card, className)}
      onClick={onOpen}
      aria-label={`Watch ${play.title}${best ? ', your best play' : ''}, ${meta}, ${length}`}
    >
      <span className={cx(styles.lift, own && styles.keyline, best && styles.foil)}>
        <Frame ratio="9 / 16" radius={own ? 11 : 'var(--r-frame)'}>
          <Picture picture={play.picture} alt="" />
          {best && <span aria-hidden="true" className={styles.sheen} />}
          <span aria-hidden="true" className={styles.shade} />
          {best && (
            <Pill tone="bone" className={styles.topLeft}>
              Best play
            </Pill>
          )}
          <span className={styles.pillRow}>
            <Pill className={styles.shrink}>
              <span className={styles.clip}>{play.tag}</span>
            </Pill>
            <Pill numeric className={styles.length}>
              {length}
            </Pill>
          </span>
        </Frame>
      </span>
      <span className={styles.text}>
        <span className={styles.title}>{play.title}</span>
        <span className={styles.meta}>{meta}</span>
      </span>
    </button>
  )
}
