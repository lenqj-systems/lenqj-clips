import type { ScoreboardRow } from '../../../domain/stats'
import { cx } from '../../../ui/cx'
import { usePhone } from '../../../ui/useMediaQuery'
import styles from './Match.module.css'

interface Column {
  label: string
  /** Read out in full by screen readers. */
  name: string
  /** On a computer: the figure's width and the gap before it (Rating also holds the row's end). */
  width: number
  phone: boolean
  read: (row: ScoreboardRow) => string
}

const dash = (value: number | undefined, suffix = '') => (value === undefined ? '—' : `${value}${suffix}`)

const COLUMNS: readonly Column[] = [
  { label: 'K', name: 'Kills', width: 56, phone: true, read: (row) => String(row.kills) },
  { label: 'D', name: 'Deaths', width: 56, phone: true, read: (row) => String(row.deaths) },
  { label: 'A', name: 'Assists', width: 56, phone: false, read: (row) => dash(row.assists) },
  { label: 'ADR', name: 'ADR', width: 56, phone: true, read: (row) => dash(row.adr) },
  { label: 'HS', name: 'Headshots', width: 56, phone: false, read: (row) => dash(row.headshots, '%') },
  { label: 'KAST', name: 'KAST', width: 56, phone: false, read: (row) => dash(row.kast, '%') },
  { label: 'Rating', name: 'Rating', width: 84, phone: true, read: (row) => row.rating?.toFixed(2) ?? '—' },
]

/** On a phone, four columns. Each width holds its figure and the gap before it; Rating also the row's end. */
const PHONE_WIDTH: Record<string, number> = { K: 40, D: 40, ADR: 48, Rating: 57 }

/** Both teams' scoreboards, the player's row raised. */
export function Scoreboard({ team, opponents, score }: { team: readonly ScoreboardRow[]; opponents: readonly ScoreboardRow[]; score: { us: number; them: number } }) {
  return (
    <section aria-label="Scoreboard" className={styles.board}>
      <TeamTable title="Your team" score={score.us} rows={team} />
      <TeamTable title="Their team" score={score.them} rows={opponents} />
    </section>
  )
}

function TeamTable({ title, score, rows }: { title: string; score: number; rows: readonly ScoreboardRow[] }) {
  const phone = usePhone()
  const columns = COLUMNS.filter((column) => !phone || column.phone)
  return (
    <div className={styles.team}>
      <div className={styles.teamHead}>
        <h3>{title}</h3>
        <span className={cx(styles.teamScore, 'num')}>{score}</span>
      </div>
      <table className={styles.table}>
        <colgroup>
          <col />
          {columns.map((column) => (
            <col key={column.label} style={{ width: phone ? PHONE_WIDTH[column.label] : column.width }} />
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
              <th scope="row" className={styles.name}>
                <span className={styles.player}>
                  <span>{row.name}</span>
                  {row.you && !phone && <span className={styles.youPill}>You</span>}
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
    </div>
  )
}
