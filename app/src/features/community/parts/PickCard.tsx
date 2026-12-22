import { duration } from '../../../domain/format'
import type { Play } from '../../../domain/types'
import { cx } from '../../../ui/cx'
import { Facts } from '../../../ui/Facts'
import { Icon } from '../../../ui/Icon'
import { Frame, Picture } from '../../../ui/Picture'
import { Pill } from '../../../ui/Pill'
import styles from './PickCard.module.css'

interface PickCardProps {
  play: Play
  /** The radio group's name: one choice per group. */
  name: string
  /** Under the title, one at each end: "Inferno" and "Round 4". */
  facts: readonly string[]
  checked: boolean
  onChoose: () => void
}

/**
 * One of the player's plays to choose, as a 9:16 card with their keyline: a radio, so the arrow keys move
 * through the set. The chosen one carries the Bone tick; the rest dim a little.
 */
export function PickCard({ play, name, facts, checked, onChoose }: PickCardProps) {
  return (
    <label className={cx(styles.pick, checked && styles.checked)}>
      <input type="radio" name={name} value={play.id} checked={checked} onChange={onChoose} className={styles.input} />
      <span className={styles.keyline}>
        <Frame ratio="9 / 16" radius={11}>
          <Picture picture={play.picture} alt="" className={styles.picture} />
          <span aria-hidden="true" className={styles.shade} />
          <span aria-hidden="true" className={styles.tick}>
            {checked && <Icon name="check" size={14} />}
          </span>
          <span className={styles.pills}>
            <Pill className={styles.tag}>{play.tag}</Pill>
            <Pill numeric>{duration(play.durationSec)}</Pill>
          </span>
        </Frame>
      </span>
      <span className={styles.text}>
        <span className={styles.title}>{play.title}</span>
        <Facts facts={facts} layout="ends" className={styles.meta} />
      </span>
    </label>
  )
}
