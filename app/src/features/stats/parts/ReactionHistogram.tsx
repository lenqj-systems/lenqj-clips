import type { CSSProperties } from 'react'
import { count } from '../../../domain/format'
import type { ReactionBin } from '../../../domain/stats'
import { cx } from '../../../ui/cx'
import styles from './Aim.module.css'

/** "12 duels at 300–400 ms"; the open ends read "under 300 ms" and "over 800 ms". */
function binText(bin: ReactionBin): string {
  const duels = count(bin.duels, 'duel')
  if (bin.from === undefined) return `${duels} under ${bin.to ?? ''} ms`
  if (bin.to === undefined) return `${duels} over ${bin.from} ms`
  return `${duels} at ${bin.from}–${bin.to} ms`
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
            const text = binText(bin)
            const height = `${((bin.duels / top) * 100).toFixed(1)}%`
            return (
              <li key={bin.from ?? 'under'} className={styles.bin} aria-label={text}>
                <span aria-hidden="true" className={styles.bar} style={{ height }} />
                <span aria-hidden="true" className={cx(styles.tip, 'num')} style={{ bottom: `calc(${height} + 10px)` }}>
                  {text}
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
