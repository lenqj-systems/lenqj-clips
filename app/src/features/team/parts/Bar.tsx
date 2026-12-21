import { cx } from '../../../ui/cx'
import styles from './parts.module.css'

/** A share from 0 to 100 as a bar, with a mark at half. Decorative: the number is always next to it. */
export function Bar({ pct, className }: { pct: number; className?: string }) {
  return (
    <span aria-hidden="true" className={cx(styles.bar, className)}>
      <span className={styles.fill} style={{ width: `${Math.max(0, Math.min(100, pct))}%` }} />
      <span className={styles.half} />
    </span>
  )
}
