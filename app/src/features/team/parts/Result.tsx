import { isWin } from '../../../domain/team'
import type { Score } from '../../../domain/types'
import { cx } from '../../../ui/cx'
import styles from './parts.module.css'

/** Win or Loss, as a small pill. */
export function Result({ score, className }: { score: Score; className?: string }) {
  const win = isWin(score)
  return <span className={cx(styles.result, win ? styles.win : styles.loss, className)}>{win ? 'Win' : 'Loss'}</span>
}
