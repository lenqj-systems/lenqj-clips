import type { ReactNode } from 'react'
import { cx } from './cx'
import styles from './Pill.module.css'

interface PillProps {
  tone?: 'scrim' | 'bone'
  /** Numbers in it (durations, counts) keep their width. */
  numeric?: boolean
  className?: string
  children: ReactNode
}

export function Pill({ tone = 'scrim', numeric = false, className, children }: PillProps) {
  return <span className={cx(styles.pill, styles[tone], numeric && 'num', className)}>{children}</span>
}
