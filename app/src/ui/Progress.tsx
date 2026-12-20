import styles from './Progress.module.css'

interface ProgressProps {
  /** "Uploading · 64%". */
  label: string
  /** 0 to 1. */
  value: number
}

export function Progress({ label, value }: ProgressProps) {
  const percent = Math.round(Math.min(1, Math.max(0, value)) * 100)
  return (
    <div className={styles.progress}>
      <span className={`${styles.line} num`}>{label}</span>
      <span
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        className={styles.track}
      >
        <span className={styles.bar} style={{ transform: `scaleX(${percent / 100})` }} />
      </span>
    </div>
  )
}
