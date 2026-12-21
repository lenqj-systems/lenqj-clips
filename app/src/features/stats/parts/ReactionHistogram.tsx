import type { CSSProperties } from 'react'
import type { ReactionBin } from '../../../domain/stats'
import { cx } from '../../../ui/cx'
import styles from './Aim.module.css'

/** "Under 300", "300–400", "800 +". */
function binLabel(bin: ReactionBin): string {
  if (bin.from === undefined) return `Under ${bin.to ?? ''}`
  if (bin.to === undefined) return `${bin.from} +`
  return `${bin.from}–${bin.to}`
}

/** Duels by reaction time, fastest on the left, with the median marked. The open ends span one step each. */
export function ReactionHistogram({ bins, medianMs }: { bins: readonly ReactionBin[]; medianMs: number }) {
  const top = Math.max(1, ...bins.map((bin) => bin.duels))
  const inner = bins.flatMap((bin) => (bin.from !== undefined && bin.to !== undefined ? [bin] : []))
  const step = inner[0] ? (inner[0].to ?? 0) - (inner[0].from ?? 0) : 100
  const start = (bins[0]?.to ?? bins[0]?.from ?? 0) - (bins[0]?.from === undefined ? step : 0)
  const end = start + step * bins.length
  const at = (ms: number) => `${(((ms - start) / (end - start)) * 100).toFixed(2)}%`
  const ticks = bins.slice(1).map((bin) => bin.from ?? 0)

  return (
    <>
      <div className={styles.plot}>
        <ol aria-label="Duels by reaction time" className={styles.bins} style={{ '--bins': bins.length } as CSSProperties}>
          {bins.map((bin) => {
            const label = binLabel(bin)
            const height = `${((bin.duels / top) * 100).toFixed(1)}%`
            return (
              <li key={label} className={styles.bin} aria-label={`${label.replace(' +', ' and over')} ms: ${bin.duels} duels`}>
                <span aria-hidden="true" className={styles.bar} style={{ height }} />
                <span aria-hidden="true" className={cx(styles.tip, 'num')} style={{ bottom: `calc(${height} + 10px)` }}>
                  {label} ms · {bin.duels} duels
                </span>
              </li>
            )
          })}
        </ol>
        <span aria-hidden="true" className={styles.baseline} />
        <span aria-hidden="true" className={styles.median} style={{ left: at(medianMs) }} />
        <span className={cx(styles.medianLabel, 'num')} style={{ left: at(medianMs) }}>
          Median {medianMs} ms
        </span>
      </div>
      <div aria-hidden="true" className={cx(styles.ticks, 'num')}>
        {ticks.map((ms) => (
          <span key={ms} className={styles.tick} style={{ left: at(ms) }}>
            {ms}
          </span>
        ))}
        <span className={styles.unit}>ms</span>
      </div>
    </>
  )
}
