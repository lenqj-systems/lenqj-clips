import type { CSSProperties } from 'react'
import { cx } from '../../../ui/cx'
import styles from './Positions.module.css'

export interface AreaRow {
  zoneId: string
  name: string
  kills: number
  deaths: number
  plays: number
  /** The bar: this area's share of the busiest one, for the kind shown. */
  share: number
}

interface AreaListProps {
  rows: readonly AreaRow[]
  kind: 'kill' | 'death'
  picked: string | undefined
  onPick: (zoneId: string) => void
  /** Read after each area's numbers: ", T side". */
  sideText: string
}

const plural = (n: number) => `${n} ${n === 1 ? 'play' : 'plays'}`

/** The map's areas, busiest first: kills and deaths in each, and how many of the player's plays happened there. */
export function AreaList({ rows, kind, picked, onPick, sideText }: AreaListProps) {
  return (
    <ol className={styles.list}>
      {rows.map((row) => (
        <li key={row.zoneId}>
          <button
            type="button"
            className={styles.area}
            aria-pressed={row.zoneId === picked}
            aria-label={`${row.name}: ${row.kills} kills, ${row.deaths} deaths${sideText}${row.plays ? `, ${plural(row.plays)}` : ''}`}
            onClick={() => onPick(row.zoneId)}
          >
            <span className={styles.areaName}>
              <span>
                {row.name}
                {row.plays > 0 && <small className="num">{plural(row.plays)}</small>}
              </span>
              <span aria-hidden="true" className={styles.track}>
                <span
                  className={cx(styles.fill, kind === 'death' && styles.fillDeath)}
                  style={{ width: `${(row.share * 100).toFixed(1)}%` } as CSSProperties}
                />
              </span>
            </span>
            <span className={cx(styles.figure, kind === 'kill' && styles.figureOn, 'num')}>{row.kills}</span>
            <span className={cx(styles.figure, kind === 'death' && styles.figureOn, 'num')}>{row.deaths}</span>
          </button>
        </li>
      ))}
    </ol>
  )
}
