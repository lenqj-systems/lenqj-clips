import { useId } from 'react'
import { cx } from './cx'
import styles from './SwitchRow.module.css'

interface SwitchRowProps {
  label: string
  /** One quieter line under the label. */
  note?: string
  on: boolean
  onChange: (on: boolean) => void
  disabled?: boolean
  className?: string
}

/** A setting that is on or off: the label and its line on the left, the switch on the right. Never red. The whole row is the switch. */
export function SwitchRow({ label, note, on, onChange, disabled, className }: SwitchRowProps) {
  const labelId = useId()
  const noteId = useId()
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-labelledby={labelId}
      aria-describedby={note ? noteId : undefined}
      disabled={disabled}
      className={cx(styles.row, className)}
      onClick={() => onChange(!on)}
    >
      <span className={styles.text}>
        <span id={labelId} className={styles.label}>
          {label}
        </span>
        {note && (
          <span id={noteId} className={styles.note}>
            {note}
          </span>
        )}
      </span>
      <span aria-hidden="true" className={styles.track}>
        <span className={styles.knob} />
      </span>
    </button>
  )
}
