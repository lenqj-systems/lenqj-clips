import { useState, type ReactNode } from 'react'
import { Button } from './Button'
import { cx } from './cx'
import styles from './ShowAll.module.css'

interface ShowAllProps<T> {
  items: readonly T[]
  /** How many show before the rest is asked for. */
  first: number
  /** What they are, for screen readers: "montages" makes the button "Show all 6 montages". */
  what: string
  /** The list, drawn from the items that show now. */
  children: (shown: readonly T[]) => ReactNode
  /** On the button's own line. */
  className?: string | undefined
}

/** A list that starts short, with a button under it for the rest, and back. */
export function ShowAll<T>({ items, first, what, children, className }: ShowAllProps<T>) {
  const [all, setAll] = useState(false)
  const label = all ? 'Show fewer' : `Show all ${items.length}`

  return (
    <>
      {children(all ? items : items.slice(0, first))}
      {items.length > first && (
        <div className={cx(styles.line, className)}>
          <Button onClick={() => setAll((was) => !was)} aria-expanded={all} aria-label={`${label} ${what}`}>
            {label}
          </Button>
        </div>
      )}
    </>
  )
}
