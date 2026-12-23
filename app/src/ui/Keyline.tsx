import type { ReactNode } from 'react'
import { cx } from './cx'
import styles from './MediaCard.module.css'

interface KeylineProps {
  /** The best play of a set: the foil frame. */
  best?: boolean
  /** Around a thumbnail in a row. */
  thin?: boolean
  /** A block for what is more than text and pictures: a player. */
  as?: 'span' | 'div'
  className?: string
  children: ReactNode
}

/** The off-white frame that marks a video as the player's own. */
export function Keyline({ best = false, thin = false, as: Tag = 'span', className, children }: KeylineProps) {
  return <Tag className={cx(styles.keyline, best && styles.foil, thin && styles.thin, className)}>{children}</Tag>
}

/** The foil's moving light, laid over the best play's picture. */
export function Sheen() {
  return <span aria-hidden="true" className={styles.sheen} />
}
