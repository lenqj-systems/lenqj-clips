import { cx } from './cx'
import styles from './Progress.module.css'

interface ProgressProps {
  /** What is happening: "Uploading". */
  label: string
  /** How far it is, at the line's far end: "64%", "Round 14 of 19". */
  figure?: string | undefined
  /** 0 to 1; 'busy' while nobody can tell how far it is. */
  value: number | 'busy'
}

export function Progress({ label, figure, value }: ProgressProps) {
  const percent = value === 'busy' ? undefined : Math.round(Math.min(1, Math.max(0, value)) * 100)
  return (
    <div className={styles.progress}>
      <span className={cx(styles.line, 'num')}>
        <span>{label}</span>
        {figure && (
          <>
            <span className="visually-hidden">, </span>
            <span className={styles.figure}>{figure}</span>
          </>
        )}
      </span>
      <span
        role="progressbar"
        aria-label={label}
        aria-valuetext={figure}
        aria-valuemin={0}
        aria-valuemax={100}
        // Left out, it reads as "busy" rather than as a number.
        aria-valuenow={percent}
        className={styles.track}
      >
        <span
          className={cx(styles.bar, percent === undefined && styles.busy)}
          style={percent === undefined ? undefined : { transform: `scaleX(${percent / 100})` }}
        />
      </span>
    </div>
  )
}
