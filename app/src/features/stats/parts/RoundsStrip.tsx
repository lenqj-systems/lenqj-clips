import type { CSSProperties } from 'react'
import type { RoundRecord } from '../../../domain/stats'
import { count, score } from '../../../domain/format'
import type { Play } from '../../../domain/types'
import { cx } from '../../../ui/cx'
import { usePhone } from '../../../ui/useMediaQuery'
import styles from './Match.module.css'

const PIPS = [5, 4, 3, 2, 1]

interface RoundsStripProps {
  rounds: readonly RoundRecord[]
  roundsPerHalf: number
  /** The player's plays in this match, by the round they were made in. */
  plays: readonly Play[]
  onWatch: (play: Play) => void
}

/** Every round of the match in two halves: won or lost, the player's kills, and the rounds that hold a play, in red. */
export function RoundsStrip({ rounds, roundsPerHalf, plays, onWatch }: RoundsStripProps) {
  const phone = usePhone()
  const playIn = new Map(plays.map((play) => [play.round, play]))
  const halves = [rounds.slice(0, roundsPerHalf), rounds.slice(roundsPerHalf)].filter((half) => half.length > 0)

  return (
    <section aria-labelledby="stats-rounds" className={styles.rounds}>
      <div className={styles.roundsHead}>
        <h2 id="stats-rounds" className="t-title-sm">
          Rounds
        </h2>
        <span className={styles.legend}>
          <span className={styles.key}>
            <span aria-hidden="true" className={styles.keyWon} />
            Won
          </span>
          <span className={styles.key}>
            <span aria-hidden="true" className={styles.keyLost} />
            Lost
          </span>
          <span className={styles.key}>
            <span aria-hidden="true" className={styles.keyKill} />
            Your kills
          </span>
          <span className={styles.key}>
            <span aria-hidden="true" className={styles.keyPlay} />
            Your play
          </span>
        </span>
      </div>
      <div className={styles.halves}>
        {halves.map((half, h) => {
          const first = h * roundsPerHalf
          const wonCount = half.filter((round) => round.won).length
          return (
            <div key={h} className={styles.half} style={{ '--rounds': half.length } as CSSProperties}>
              <p className={styles.halfHead}>
                {h === 0 ? 'First half' : 'Second half'}
                <span className="num">{score(wonCount, half.length - wonCount)}</span>
              </p>
              <ol className={styles.strip}>
                {half.map((round, i) => {
                  const number = first + i + 1
                  const play = playIn.get(number)
                  const label = `Round ${number}, ${round.won ? 'won' : 'lost'}, ${count(round.kills, 'kill', 'kills')}${play ? `. Your play: ${play.title}` : ''}`
                  const cell = (
                    <>
                      <span aria-hidden="true" className={cx(styles.number, 'num')}>
                        {number}
                      </span>
                      <span aria-hidden="true" className={styles.pips}>
                        {PIPS.map((pip) => (
                          <span key={pip} className={cx(styles.pip, round.kills >= pip && styles.kill)} />
                        ))}
                      </span>
                      <span aria-hidden="true" className={cx(styles.result, round.won && styles.resultWon)} />
                    </>
                  )
                  if (phone) {
                    return (
                      <li key={number} aria-label={play ? undefined : label}>
                        {play ? (
                          <button type="button" className={cx(styles.round, styles.playRound)} aria-label={`${label}. Watch it`} onClick={() => onWatch(play)}>
                            {cell}
                          </button>
                        ) : (
                          <span className={styles.round}>{cell}</span>
                        )}
                      </li>
                    )
                  }
                  return (
                    <li key={number} aria-label={label} className={styles.round}>
                      {cell}
                      {play ? (
                        <button type="button" className={styles.tag} aria-label={`Watch your play: ${play.title}`} onClick={() => onWatch(play)}>
                          {play.tag}
                        </button>
                      ) : (
                        <span aria-hidden="true" className={styles.noTag} />
                      )}
                    </li>
                  )
                })}
              </ol>
            </div>
          )
        })}
      </div>
    </section>
  )
}
