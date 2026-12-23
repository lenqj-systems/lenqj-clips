import type { ReactNode } from 'react'
import styles from './Empty.module.css'

interface EmptyProps {
  /** What goes here: "Your plays show up here." */
  line: string
  /** The way to put something here. */
  children?: ReactNode
}

/** Stands where there is nothing to show yet. */
export function Empty({ line, children }: EmptyProps) {
  return (
    <div className={styles.empty}>
      <p className="soft">{line}</p>
      {children}
    </div>
  )
}
