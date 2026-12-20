import { useId, useRef, type KeyboardEvent } from 'react'
import styles from './Choice.module.css'
import { cx } from './cx'

export interface TabOption<T extends string> {
  value: T
  label: string
  count?: number
}

interface TabsProps<T extends string> {
  label: string
  options: readonly TabOption<T>[]
  value: T
  onChange: (value: T) => void
  /** The id prefix of the panels: each panel is `${panelId}-${value}`. */
  panelId: string
  className?: string
}

/** Page tabs. Arrow keys move between them, as in any tab list. */
export function Tabs<T extends string>({ label, options, value, onChange, panelId, className }: TabsProps<T>) {
  const list = useRef<HTMLDivElement>(null)
  const id = useId()

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const index = options.findIndex((o) => o.value === value)
    const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0
    if (!step || index < 0) return
    event.preventDefault()
    const next = options[(index + step + options.length) % options.length]
    if (!next) return
    onChange(next.value)
    list.current?.querySelector<HTMLButtonElement>(`[data-value="${next.value}"]`)?.focus()
  }

  return (
    <div ref={list} role="tablist" aria-label={label} className={cx(styles.tabs, className)} onKeyDown={onKeyDown} data-id={id}>
      {options.map((option) => {
        const selected = option.value === value
        return (
          <button
            key={option.value}
            id={`${panelId}-${option.value}-tab`}
            type="button"
            role="tab"
            aria-selected={selected}
            aria-controls={`${panelId}-${option.value}`}
            tabIndex={selected ? 0 : -1}
            data-value={option.value}
            className={styles.tab}
            onClick={() => onChange(option.value)}
          >
            {option.label}
            {option.count !== undefined && <span className="num muted" style={{ fontWeight: 500 }}>{option.count}</span>}
          </button>
        )
      })}
    </div>
  )
}
