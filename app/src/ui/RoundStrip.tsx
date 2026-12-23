import type { CSSProperties, ReactNode } from 'react'
import { score } from '../domain/format'
import { cx } from './cx'
import styles from './RoundStrip.module.css'
import { Section } from './Section'

export interface StripRound {
  number: number
  won: boolean
  /** All of it in words, for screen readers: "Round 17, won, 5 kills". */
  said: string
  /** What the page marks in a round, between its number and its result. */
  mark: ReactNode
  /** The play made in it, which a press on the round opens. */
  play?: { tag: string; watch: string; onWatch: () => void } | undefined
}

export interface StripHalf {
  /** "First half". */
  label: string
  /** "T side". */
  side?: string | undefined
  won: number
  lost: number
  rounds: readonly StripRound[]
}

interface RoundStripProps {
  halves: readonly StripHalf[]
  /** What the page's own marks mean. Won and lost are always explained. */
  marks: readonly { label: string; mark: ReactNode }[]
  /** What the red tag is: "Your play". */
  playLabel: string
}

/** Every round of a match by half: won or lost, what the page marks in it, and in red the rounds with a play to watch. */
export function RoundStrip({ halves, marks, playLabel }: RoundStripProps) {
  const legend = (
    <ul className={styles.legend} aria-label="Key">
      <li>
        <span aria-hidden="true" className={cx(styles.line, styles.won)} />
        Won
      </li>
      <li>
        <span aria-hidden="true" className={styles.line} />
        Lost
      </li>
      {marks.map(({ label, mark }) => (
        <li key={label}>
          <span aria-hidden="true">{mark}</span>
          {label}
        </li>
      ))}
      <li>
        <span aria-hidden="true" className={styles.keyPlay} />
        {playLabel}
      </li>
    </ul>
  )
  return (
    <Section title="Rounds" size="small" aside={legend} className={styles.section}>
      <div className={styles.halves}>
        {halves.map((half) => (
          <div key={half.label} className={styles.half} style={{ '--rounds': half.rounds.length } as CSSProperties}>
            <p className={cx(styles.halfHead, 'num')}>
              {half.label} <strong>{score(half.won, half.lost)}</strong>
              {half.side && <span className={styles.halfSide}> {half.side}</span>}
            </p>
            <ol className={styles.rounds} start={half.rounds[0]?.number}>
              {half.rounds.map((round) => (
                <li key={round.number}>
                  <Cell round={round} />
                </li>
              ))}
            </ol>
          </div>
        ))}
      </div>
    </Section>
  )
}

function Cell({ round }: { round: StripRound }) {
  const { play } = round
  const inside = (
    <>
      <span aria-hidden="true" className={cx(styles.number, 'num')}>
        {round.number}
      </span>
      <span aria-hidden="true">{round.mark}</span>
      <span aria-hidden="true" className={cx(styles.line, round.won && styles.won)} />
    </>
  )
  return play ? (
    <button type="button" className={cx(styles.cell, styles.withPlay)} onClick={play.onWatch} aria-label={`${round.said}. ${play.watch}`}>
      {inside}
      <span className={styles.tag}>{play.tag}</span>
    </button>
  ) : (
    <span className={styles.cell}>
      {inside}
      <span className="visually-hidden">{round.said}</span>
    </span>
  )
}
