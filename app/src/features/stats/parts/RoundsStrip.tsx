import type { RoundRecord } from '../../../domain/stats'
import { count } from '../../../domain/format'
import { byHalf } from '../../../domain/rounds'
import type { Play } from '../../../domain/types'
import { cx } from '../../../ui/cx'
import { RoundStrip } from '../../../ui/RoundStrip'
import styles from './Match.module.css'

const PIPS = [5, 4, 3, 2, 1]

interface RoundsStripProps {
  rounds: readonly RoundRecord[]
  roundsPerHalf: number
  /** The player's plays in this match, by the round they were made in. */
  plays: readonly Play[]
  onWatch: (play: Play) => void
}

/** Every round of the match with the player's kills in it, one pip each. */
export function RoundsStrip({ rounds, roundsPerHalf, plays, onWatch }: RoundsStripProps) {
  const playIn = new Map(plays.map((play) => [play.round, play]))
  return (
    <RoundStrip
      playLabel="Your play"
      marks={[{ label: 'Your kills', mark: <span className={cx(styles.pip, styles.kill)} /> }]}
      halves={byHalf(rounds, roundsPerHalf).map((half) => ({
        ...half,
        rounds: half.rounds.map((round, i) => {
          const number = half.start + i + 1
          const play = playIn.get(number)
          return {
            number,
            won: round.won,
            said: `Round ${number}, ${round.won ? 'won' : 'lost'}, ${count(round.kills, 'kill')}`,
            mark: (
              <span className={styles.pips}>
                {PIPS.map((pip) => (
                  <span key={pip} className={cx(styles.pip, round.kills >= pip && styles.kill)} />
                ))}
              </span>
            ),
            play: play && { tag: play.tag, watch: `Watch your play: ${play.title}`, onWatch: () => onWatch(play) },
          }
        }),
      }))}
    />
  )
}
