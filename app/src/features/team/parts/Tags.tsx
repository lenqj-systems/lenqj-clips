import { Icon } from '../../../ui/Icon'
import styles from './parts.module.css'

/** "Invited" next to someone who has not joined yet. */
export function InvitedTag() {
  return <span className={styles.invited}>Invited</span>
}

/** "Has them": a teammate already took their plays; "Has it" when there is one. */
export function HasThem({ plays }: { plays: number }) {
  return (
    <span className={styles.has}>
      <Icon name="check" size="sm" />
      {plays === 1 ? 'Has it' : 'Has them'}
    </span>
  )
}
