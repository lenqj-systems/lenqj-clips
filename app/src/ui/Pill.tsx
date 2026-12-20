import type { ReactNode } from 'react'
import { cx } from './cx'
import styles from './Pill.module.css'

interface PillProps {
  tone?: 'scrim' | 'bone'
  size?: 'md' | 'lg'
  /** Numbers in it (durations, counts) keep their width. */
  numeric?: boolean
  className?: string
  children: ReactNode
}

export function Pill({ tone = 'scrim', size = 'md', numeric = false, className, children }: PillProps) {
  return <span className={cx(styles.pill, styles[tone], size === 'lg' && styles.lg, numeric && 'num', className)}>{children}</span>
}
