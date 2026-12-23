import { useId } from 'react'
import type { ScoreboardRow } from '../domain/stats'
import { cx } from './cx'
import styles from './Scoreboards.module.css'
import { usePhone } from './useMediaQuery'
import { YouTag } from './YouTag'

interface Column {
  label: string
  /** Read out in full by screen readers. */
  name: string
  /** The figure and the gap before it. */
  width?: number
  /** Shown on a phone too, this wide. */
  phone?: number
  read: (row: ScoreboardRow) => string
}

const WIDTH = 56
const dash = (value: number | undefined, unit = '') => (value === undefined ? '—' : `${value}${unit}`)

const COLUMNS: readonly Column[] = [
  { label: 'K', name: 'Kills', phone: 40, read: (row) => String(row.kills) },
  { label: 'D', name: 'Deaths', phone: 40, read: (row) => String(row.deaths) },
  { label: 'A', name: 'Assists', read: (row) => dash(row.assists) },
  { label: 'ADR', name: 'ADR', phone: 48, read: (row) => dash(row.adr) },
  { label: 'HS', name: 'Headshots', read: (row) => dash(row.headshots, '%') },
  { label: 'KAST', name: 'KAST', read: (row) => dash(row.kast, '%') },
  { label: 'Rating', name: 'Rating', width: 80, phone: 64, read: (row) => row.rating?.toFixed(2) ?? '—' },
]

export interface Side {
  /** "Your team", "Copper Line". */
  title: string
  score: number
  rows: readonly ScoreboardRow[]
}

/** The scoreboard of a match: both teams, side by side where there is room, the player's row raised. */
export function Scoreboards({ sides }: { sides: readonly Side[] }) {
  return (
    <div className={styles.boards}>
      {sides.map((side) => (
        <Board key={side.title} {...side} />
      ))}
    </div>
  )
}

function Board({ title, score, rows }: Side) {
  const phone = usePhone()
  const titleId = useId()
  const columns = phone ? COLUMNS.filter((column) => column.phone) : COLUMNS
  return (
    <section aria-labelledby={titleId} className={styles.board}>
      <div className={styles.head}>
        <h2 id={titleId} className="t-title-sm">
          {title}
        </h2>
        <span className={cx(styles.score, 'num')}>{score}</span>
      </div>
      <table className={styles.table}>
        <colgroup>
          <col />
          {columns.map((column) => (
            <col key={column.label} style={{ width: phone ? column.phone : (column.width ?? WIDTH) }} />
          ))}
        </colgroup>
        <thead>
          <tr>
            <th scope="col">Player</th>
            {columns.map((column) => (
              <th key={column.label} scope="col">
                <abbr title={column.name}>{column.label}</abbr>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.name} className={cx(row.you && styles.you)}>
              <th scope="row">
                <span className={styles.player}>
                  <span className={styles.name}>{row.name}</span>
                  {row.you && !phone && <YouTag />}
                </span>
              </th>
              {columns.map((column) => (
                <td key={column.label} className="num">
                  {column.read(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  )
}
