import { type KeyboardEvent, useRef } from 'react'
import { cx } from '../../../ui/cx'
import styles from './parts.module.css'

interface SegmentedProps<T extends string> {
  label: string
  options: readonly { value: T; label: string; note?: string }[]
  value: T
  onChange: (value: T) => void
  className?: string
}

/** One of two or three, in a single track: Monthly / Yearly, Intro / Outro. */
export function Segmented<T extends string>({ label, options, value, onChange, className }: SegmentedProps<T>) {
  const group = useRef<HTMLDivElement>(null)
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = event.key === 'ArrowRight' || event.key === 'ArrowDown' ? 1 : event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? -1 : 0
    const index = options.findIndex((option) => option.value === value)
    if (!step || index < 0) return
    event.preventDefault()
    const next = options[(index + step + options.length) % options.length]
    if (!next) return
    onChange(next.value)
    group.current?.querySelector<HTMLButtonElement>(`[data-value="${next.value}"]`)?.focus()
  }
  return (
    <div ref={group} role="radiogroup" aria-label={label} className={cx(styles.segmented, className)} onKeyDown={onKeyDown}>
      {options.map((option) => {
        const checked = option.value === value
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={checked}
            tabIndex={checked ? 0 : -1}
            data-value={option.value}
            className={styles.segmentedOption}
            onClick={() => onChange(option.value)}
          >
            {option.label}
            {option.note && <span className={styles.segmentedNote}>{option.note}</span>}
          </button>
        )
      })}
    </div>
  )
}
