import { cx } from '../../../ui/cx'
import styles from './Aim.module.css'

/** Degrees from the centre to the target's edge. */
const REACH = 20
const RINGS = [5, 10, 15]

const across = (degrees: number) => (degrees / (REACH * 2)) * 100

/** Where enemies first showed up around the crosshair: rings at 5°, 10° and 15°, and the median, dashed and named above. */
export function CrosshairTarget({ marks, medianDegrees }: { marks: readonly { x: number; y: number }[]; medianDegrees: number }) {
  const above = marks.filter((mark) => mark.y > 0).length
  const median = `${medianDegrees.toFixed(1)}°`
  return (
    <>
      <p aria-hidden="true" className={cx(styles.medianKey, 'num')}>
        <span className={styles.medianLine} />
        Median {median}
      </p>
      <div
        role="img"
        aria-label={`Where enemies show up around your crosshair: median ${median} off, ${above * 2 > marks.length ? 'more often above it' : 'all around it'}`}
        className={styles.target}
      >
        {RINGS.map((degrees) => (
          <span key={degrees} className={styles.ring} style={{ width: `${across(degrees) * 2}%`, height: `${across(degrees) * 2}%` }} />
        ))}
        <span className={styles.medianRing} style={{ width: `${across(medianDegrees) * 2}%`, height: `${across(medianDegrees) * 2}%` }} />
        {marks.map((mark, i) => (
          <span key={i} className={styles.mark} style={{ left: `${50 + across(mark.x)}%`, top: `${50 - across(mark.y)}%` }} />
        ))}
        {RINGS.slice(1).map((degrees) => (
          <span key={degrees} className={cx(styles.ringLabel, 'num')} style={{ top: `${50 + across(degrees)}%` }}>
            {degrees}°
          </span>
        ))}
        <span className={styles.crossH} />
        <span className={styles.crossV} />
      </div>
    </>
  )
}
