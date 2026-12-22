import { cx } from './cx'
import styles from './ResultPill.module.css'

/** "Win" or "Loss" beside a match. */
export function ResultPill({ win, large = false, className }: { win: boolean; large?: boolean; className?: string }) {
  return <span className={cx(styles.pill, win ? styles.win : styles.loss, large && styles.large, className)}>{win ? 'Win' : 'Loss'}</span>
}
