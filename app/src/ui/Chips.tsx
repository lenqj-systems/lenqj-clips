import { cx } from './cx'
import styles from './Choice.module.css'

export interface ChipOption<T extends string> {
  value: T
  label: string
  /** Its full name for screen readers, where the label is cut short: "Both sides" for "Both". */
  said?: string
  count?: number
}

interface ChipsProps<T extends string> {
  /** What the chips choose, for screen readers: "Time range", "Kind of play". */
  label: string
  options: readonly ChipOption<T>[]
  value: T
  onChange: (value: T) => void
  /** On a phone, keep them on one row and scroll sideways. */
  scroll?: boolean
  /** A size down, inside a panel or beside a heading. */
  size?: 'sm' | 'md'
  className?: string
}

/** One choice from a row of chips. They sit above what they filter. */
export function Chips<T extends string>({ label, options, value, onChange, scroll = false, size = 'md', className }: ChipsProps<T>) {
  return (
    <div role="group" aria-label={label} className={cx(styles.chips, scroll && styles.scroll, size === 'sm' && styles.small, className)}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          aria-label={option.said}
          className={styles.chip}
          onClick={() => onChange(option.value)}
        >
          {option.label}
          {option.count !== undefined && (
            <span className={cx(styles.count, 'num')}>
              <span className="visually-hidden">, </span>
              {option.count}
            </span>
          )}
        </button>
      ))}
    </div>
  )
}
