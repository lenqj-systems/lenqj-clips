import { Icon } from '../../../ui/Icon'
import { cx } from '../../../ui/cx'
import styles from './parts.module.css'

/** "You" next to the player's own name. */
export function YouTag() {
  return <span className={cx(styles.tag, styles.tagYou)}>You</span>
}

/** "Invited" next to someone who has not joined yet. */
export function InvitedTag() {
  return <span className={cx(styles.tag, styles.tagInvited)}>Invited</span>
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
