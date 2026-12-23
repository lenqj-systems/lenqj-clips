import { Children, type CSSProperties, type ReactNode } from 'react'
import styles from './CardGrid.module.css'
import { cx } from './cx'
import { Frame } from './Picture'
import row from './Sideways.module.css'

type Across =
  /** Cards in a row on a computer; and on a tablet or in a narrow window, the same when left out. */
  | { columns: number; narrow?: number; fit?: undefined }
  /** Or as many as the room holds, each at least this many pixels wide: beside a panel, where the room is not the window's. */
  | { fit: number; columns?: undefined; narrow?: undefined }

type CardGridProps = Across & {
  /** Names the list where no heading above it does. */
  label?: string
  /** Cards in a row on a phone. */
  phone?: number
  /** Or, on a phone, one row that scrolls sideways, each card this many pixels wide. */
  sideways?: number
  /** Its cards are on their way. */
  busy?: boolean
  className?: string | undefined
  /** The cards. */
  children: ReactNode
}

/**
 * Cards in rows. Along a row the pictures end together, the titles start together and so do the facts
 * under them, however many lines a title takes.
 */
export function CardGrid({ label, columns, narrow = columns, fit, phone = 3, sideways, busy = false, className, children }: CardGridProps) {
  const between = columns === undefined || columns < 6 ? undefined : columns > 6 ? 'var(--s4)' : 'var(--s5)'
  return (
    <ul
      aria-label={label}
      aria-busy={busy || undefined}
      className={cx(styles.grid, fit !== undefined && styles.fit, sideways !== undefined && cx(styles.sideways, row.cards), className)}
      style={
        {
          '--columns': columns,
          '--narrow': narrow,
          '--fit': fit && `${fit}px`,
          '--phone': phone,
          '--between': between,
          '--card': sideways && `${sideways}px`,
        } as CSSProperties
      }
    >
      {Children.map(children, (card) => (
        <li>{card}</li>
      ))}
    </ul>
  )
}

/** Holds a card's place while it is on its way, so nothing on the page jumps when it comes. */
export function WaitingCard({ ratio }: { ratio: string }) {
  return (
    <div className={styles.waiting}>
      <Frame ratio={ratio} radius="var(--r-row)">
        {null}
      </Frame>
    </div>
  )
}
