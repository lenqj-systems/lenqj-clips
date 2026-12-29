import { useState, type CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { pathTo } from '../../../app/features'
import { shortDate } from '../../../domain/format'
import { matchTitle } from '../../../domain/library'
import { OUTCOMES, outcomeOf, type Outcome } from '../../../domain/outcome'
import type { Match } from '../../../domain/types'
import { Chips } from '../../../ui/Chips'
import { cx } from '../../../ui/cx'
import { usePhone } from '../../../ui/useMediaQuery'
import { PROGRESS_MEASURES, type ProgressMeasure } from '../measures'
import panel from './Panel.module.css'
import styles from './ProgressChart.module.css'

const HEIGHT = 220
const WINDOW = 5

/** What a dot can say, in the legend's order. */
const LEGEND: readonly Outcome[] = ['win', 'draw', 'loss']

/** The measures every one of these matches carries: a game whose demos lack ADR has no ADR chip. */
function progressMeasures(matches: readonly Match[]): ProgressMeasure[] {
  return PROGRESS_MEASURES.filter((measure) => matches.every((match) => measure.read(match.stats) !== undefined))
}

/** Each value's average with the four before it. */
function rolling(values: readonly number[]): number[] {
  return values.map((_, i) => {
    const window = values.slice(Math.max(0, i - (WINDOW - 1)), i + 1)
    return window.reduce((sum, v) => sum + v, 0) / window.length
  })
}

/** Pixels from the top of the plot, the value held to the plot's ends. */
function top(value: number, measure: ProgressMeasure): number {
  const held = Math.max(measure.lo, Math.min(measure.hi, value))
  return Math.round((HEIGHT - ((held - measure.lo) / (measure.hi - measure.lo)) * HEIGHT) * 10) / 10
}

/**
 * Progress: one dot per match, oldest first, filled for a win and hollow for a loss; the line is the last five matches'
 * average. One measure at a time, on its own scale; the chips switch it. It takes two matches to show
 * any, and more than five to tell the last ones from the first.
 */
export function ProgressChart({ matches }: { matches: readonly Match[] }) {
  const phone = usePhone()
  const measures = progressMeasures(matches)
  const [chosen, setChosen] = useState<ProgressMeasure['id']>('rating')
  const measure = measures.find((m) => m.id === chosen) ?? measures[0]
  if (!measure || matches.length < 2) return null

  const values = matches.map((match) => measure.read(match.stats) ?? measure.lo)
  const averages = rolling(values)
  const ended = matches.map((match) => outcomeOf(match.score))
  const n = matches.length
  const line = averages.map((avg, i) => `${(((i + 0.5) / n) * 1000).toFixed(1)},${top(avg, measure).toFixed(1)}`).join(' ')
  const firstFive = averages[WINDOW - 1] ?? 0
  const lastFive = averages[n - 1] ?? 0
  const change = measure.format(lastFive) === measure.format(firstFive) ? 0 : lastFive - firstFive
  const days = [...new Set([matches[0], matches[n - 1]].map((match) => (match ? shortDate(match.playedOn) : '')))]

  return (
    <section aria-labelledby="stats-progress" className={cx(panel.panel, styles.panel)}>
      <div className={styles.top}>
        <div>
          <h2 id="stats-progress" className={panel.title}>
            Progress
          </h2>
          {n > WINDOW && (
            <p className={panel.sub}>
              Last {WINDOW} matches <b>{measure.format(lastFive)}</b>,{' '}
              {change === 0
                ? `the same as the first ${WINDOW}`
                : `${change > 0 ? 'up' : 'down'} from ${measure.format(firstFive)} in the first ${WINDOW}`}
            </p>
          )}
        </div>
        <div className={styles.measures}>
          <Chips
            label="Show the progress of"
            options={measures.map((m) => ({ value: m.id, label: m.label }))}
            value={measure.id}
            onChange={setChosen}
            size="sm"
          />
        </div>
      </div>

      <div className={styles.legend}>
        {LEGEND.filter((outcome) => outcome !== 'draw' || ended.includes('draw')).map((outcome) => (
          <span key={outcome} className={styles.key}>
            <span aria-hidden="true" className={cx(styles.mark, styles[outcome])} />
            {OUTCOMES[outcome]}
          </span>
        ))}
        <span className={styles.key}>
          <span aria-hidden="true" className={styles.average} />
          Last {WINDOW} average
        </span>
        {measure.reference && (
          <span className={styles.key}>
            <span aria-hidden="true" className={styles.referenceKey} />
            {measure.reference.label}
          </span>
        )}
      </div>

      <div className={styles.plot}>
        {measure.grid.map((value) => {
          const y = top(value, measure)
          return (
            <span key={value} aria-hidden="true">
              <span className={cx(styles.grid, measure.reference?.value === value && styles.reference)} style={{ top: y }} />
              <span className={styles.gridLabel} style={{ top: y - 8 }}>
                {measure.format(value)}
              </span>
            </span>
          )
        })}
        <svg aria-hidden="true" viewBox={`0 0 1000 ${HEIGHT}`} preserveAspectRatio="none" className={styles.line}>
          <polyline
            points={line}
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinejoin="round"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        <ol aria-label={`${measure.label} by match, oldest first`} className={styles.columns} style={{ '--points': n } as CSSProperties}>
          {matches.map((match, i) => {
            const y = top(values[i] ?? measure.lo, measure)
            const outcome = ended[i] ?? 'draw'
            const title = matchTitle(match)
            const date = shortDate(match.playedOn)
            const value = measure.format(values[i] ?? 0)
            // Near either end it opens inwards, so it stays on the panel.
            const edge = n >= 8 && i >= n * 0.75 ? styles.tipEnd : n >= 8 && i < n * 0.25 ? styles.tipStart : undefined
            return (
              <li key={match.id} className={styles.column}>
                <Link
                  to={pathTo('stats-match', { matchId: match.id }) ?? '#'}
                  className={styles.hit}
                  aria-label={`${title}, ${date}, ${measure.label.toLowerCase()} ${value}, ${outcome}. Open the match`}
                >
                  <span aria-hidden="true" className={styles.crosshair} />
                  <span aria-hidden="true" className={cx(styles.dot, styles[outcome])} style={{ top: y }} />
                  <span aria-hidden="true" className={cx(styles.tip, edge)} style={{ top: y > 100 ? y - 92 : y + 16 }}>
                    <b>{title}</b>
                    <span>{date}</span>
                    <span>{measure.label}</span>
                    <b>{value}</b>
                    <span>Last {WINDOW} average</span>
                    <b>{measure.format(averages[i] ?? 0)}</b>
                  </span>
                </Link>
              </li>
            )
          })}
        </ol>
      </div>
      <div aria-hidden="true" className={styles.ends}>
        {days.map((day) => (
          <span key={day}>{day}</span>
        ))}
      </div>
      {phone && <p className={styles.note}>Tap a match to open it</p>}
    </section>
  )
}
