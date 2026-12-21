import { cx } from '../../../ui/cx'
import { Icon } from '../../../ui/Icon'
import styles from './StatusPill.module.css'

export type StatusTone = 'on' | 'off' | 'warn'

interface StatusPillProps {
  tone: StatusTone
  children: string
  className?: string
}

/** Where an account stands: Linked (Bone Ink with a tick), Not linked (tonal), Needs a new code (a ring with a warning). */
export function StatusPill({ tone, children, className }: StatusPillProps) {
  return (
    <span className={cx(styles.pill, styles[tone], className)}>
      {tone === 'on' && <Icon name="check" size={14} stroke={2.4} />}
      {tone === 'warn' && <Icon name="warn" size={14} />}
      {children}
    </span>
  )
}
