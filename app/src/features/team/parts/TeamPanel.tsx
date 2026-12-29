import { useId, type ReactNode, type Ref } from 'react'
import { cx } from '../../../ui/cx'
import styles from './TeamPanel.module.css'

interface TeamPanelProps {
  title: string
  /** Across from the title: a way on, or what can be changed. */
  aside?: ReactNode
  /** Reads as a list on a phone, outside a panel. */
  bare?: boolean
  /** With `onPress`, for a panel that keeps the focus when a pressed control goes away (ui/useKeepFocus.ts). */
  ref?: Ref<HTMLElement>
  onPress?: () => void
  children: ReactNode
}

/** A block beside the team's montages. */
export function TeamPanel({ title, aside, bare = false, ref, onPress, children }: TeamPanelProps) {
  const titleId = useId()
  return (
    <section ref={ref} aria-labelledby={titleId} tabIndex={onPress ? -1 : undefined} onClickCapture={onPress} className={cx(styles.panel, bare && styles.bare)}>
      <div className={styles.head}>
        <h2 id={titleId} className="t-title-sm">
          {title}
        </h2>
        {aside}
      </div>
      {children}
    </section>
  )
}
