import { duration, said, type Fact } from '../domain/format'
import type { Play } from '../domain/types'
import { cx } from './cx'
import { Facts } from './Facts'
import styles from './MediaCard.module.css'
import { Pill } from './Pill'
import { Frame, Picture } from './Picture'
import { usePhone } from './useMediaQuery'

interface PlayCardProps {
  play: Play
  /** Under the title, one at each end: "Round 17" and "AK-47". A phone has room for the first. */
  facts: readonly Fact[]
  /**
   * `own` draws the off-white keyline (the foil one on the best play);
   * `none` is a play that is not the player's, like a teammate's.
   */
  frame?: 'own' | 'none'
  onOpen: () => void
  className?: string
}

/** A play as a 9:16 card: the frame, its kind and length, its title. */
export function PlayCard({ play, facts, frame = 'own', onOpen, className }: PlayCardProps) {
  const own = frame === 'own'
  const best = own && play.best
  const length = duration(play.durationSec)
  const phone = usePhone()
  return (
    <button
      type="button"
      className={cx(styles.card, className)}
      onClick={onOpen}
      aria-label={`Watch ${play.title}${best ? ', your best play' : ''}, ${said([...facts, length])}`}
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
        <Facts facts={phone ? facts.slice(0, 1) : facts} layout="ends" className={styles.meta} />
      </span>
    </button>
  )
}
