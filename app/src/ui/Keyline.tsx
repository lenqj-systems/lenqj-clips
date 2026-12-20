import type { ReactNode } from 'react'
import { cx } from './cx'
import styles from './MediaCard.module.css'

interface KeylineProps {
  /** The best play of a set: the foil frame. */
  best?: boolean
  className?: string
  children: ReactNode
}

/** The off-white frame that marks a video as the player's own. */
export function Keyline({ best = false, className, children }: KeylineProps) {
  return <span className={cx(styles.keyline, best && styles.foil, className)}>{children}</span>
}

/** The foil's moving light, laid over the best play's picture. */
export function Sheen() {
  return <span aria-hidden="true" className={styles.sheen} />
}
