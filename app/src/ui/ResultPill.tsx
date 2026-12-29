import { OUTCOMES, type Outcome } from '../domain/outcome'
import { cx } from './cx'
import styles from './ResultPill.module.css'

/** "Win", "Loss" or "Draw" beside a match. */
export function ResultPill({ outcome, large = false, className }: { outcome: Outcome; large?: boolean; className?: string }) {
  return <span className={cx(styles.pill, styles[outcome], large && styles.large, className)}>{OUTCOMES[outcome]}</span>
}
