import { cx } from './cx'
import styles from './CountBadge.module.css'

interface CountBadgeProps {
  /** Nothing shows at zero. */
  count: number
  /** For screen readers, after the name it stands by: "3 new". */
  said: string
  className?: string | undefined
}

/** The red count on an entry of the menu: something there waits for the player. */
export function CountBadge({ count, said, className }: CountBadgeProps) {
  if (count === 0) return null
  return (
    <span className={cx(styles.badge, className)}>
      <span aria-hidden="true">{count}</span>
      <span className="visually-hidden">, {said}</span>
    </span>
  )
}
