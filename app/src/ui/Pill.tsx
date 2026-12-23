import type { ReactNode } from 'react'
import { cx } from './cx'
import styles from './Pill.module.css'

interface PillProps {
  tone?: 'scrim' | 'bone'
  className?: string
  children: ReactNode
}

export function Pill({ tone = 'scrim', className, children }: PillProps) {
  return <span className={cx(styles.pill, styles[tone], className)}>{children}</span>
}
