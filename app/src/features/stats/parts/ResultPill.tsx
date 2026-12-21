import { cx } from '../../../ui/cx'
import styles from './ResultPill.module.css'

/** "Win" or "Loss" beside a match. */
export function ResultPill({ win, large = false }: { win: boolean; large?: boolean }) {
  return <span className={cx(styles.pill, win ? styles.win : styles.loss, large && styles.large)}>{win ? 'Win' : 'Loss'}</span>
}
