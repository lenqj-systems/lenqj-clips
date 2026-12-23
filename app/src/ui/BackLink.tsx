import { Link } from 'react-router-dom'
import styles from './BackLink.module.css'
import { cx } from './cx'
import { Icon } from './Icon'

export interface Back {
  /** The page this one belongs to. A page this build of the site does not have has no address, and no link. */
  to: string | undefined
  /** Its name: "Studio", "My plays". */
  label: string
}

interface BackLinkProps extends Back {
  /** For a panel that changes in place: Back in the browser then leaves the page, not the panel. */
  replace?: boolean
  className?: string | undefined
}

/** "‹ Studio": the way back to where a page, or a panel, belongs. */
export function BackLink({ to, label, replace = false, className }: BackLinkProps) {
  if (!to) return null
  return (
    <Link to={to} replace={replace} className={cx(styles.back, className)}>
      <Icon name="back" size={16} />
      {label}
    </Link>
  )
}
