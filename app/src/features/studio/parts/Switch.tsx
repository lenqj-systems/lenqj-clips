import styles from './parts.module.css'

interface SwitchProps {
  title: string
  note?: string
  checked: boolean
  onChange: (checked: boolean) => void
}

/** A setting that is on or off: the whole row is the switch. */
export function Switch({ title, note, checked, onChange }: SwitchProps) {
  return (
    <button type="button" role="switch" aria-checked={checked} className={styles.switchRow} onClick={() => onChange(!checked)}>
      <span className={styles.switchText}>
        <span className={styles.switchTitle}>{title}</span>
        {note && <span className={styles.switchNote}>{note}</span>}
      </span>
      <span aria-hidden="true" className={styles.switchTrack}>
        <span className={styles.switchKnob} />
      </span>
    </button>
  )
}
