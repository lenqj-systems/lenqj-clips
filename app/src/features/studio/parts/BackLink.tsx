import { Link } from 'react-router-dom'
import { Icon } from '../../../ui/Icon'
import styles from './parts.module.css'

/** "‹ Studio" above a page title. */
export function BackLink({ to, label }: { to: string | undefined; label: string }) {
  if (!to) return null
  return (
    <Link to={to} className={styles.back}>
      <Icon name="back" size={16} />
      {label}
    </Link>
  )
}
