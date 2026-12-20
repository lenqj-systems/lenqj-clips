import { useLibrary } from '../../data/hooks'
import { newPlayCount } from '../../domain/library'
import { cx } from '../../ui/cx'
import styles from './NewPlaysBadge.module.css'

/** The red count on My plays: plays the server cut that the player has not opened yet. */
export function NewPlaysBadge({ className }: { className?: string }) {
  const { data } = useLibrary()
  const count = data ? newPlayCount(data.matches) : 0
  if (!count) return null
  return (
    <span className={cx(styles.badge, 'num', className)}>
      <span aria-hidden="true">{count}</span>
      <span className="visually-hidden">, {count} new</span>
    </span>
  )
}
