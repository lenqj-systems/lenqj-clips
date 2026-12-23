import { Icon } from '../../../ui/Icon'
import styles from './parts.module.css'

/** "Invited" next to someone who has not joined yet. */
export function InvitedTag() {
  return <span className={styles.invited}>Invited</span>
}

/** "Has them": a teammate already took their plays. */
export function HasThem() {
  return (
    <span className={styles.has}>
      <Icon name="check" size={16} stroke={2.2} />
      Has them
    </span>
  )
}
