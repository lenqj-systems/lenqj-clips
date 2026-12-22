import type { FriendMeasure, FriendRecord } from '../../../domain/stats'
import { count } from '../../../domain/format'
import { cx } from '../../../ui/cx'
import { Icon } from '../../../ui/Icon'
import type { Measure } from '../measures'
import styles from './Friends.module.css'

interface HeadToHeadProps {
  you: FriendRecord
  friend: FriendRecord
  measures: readonly (readonly [FriendMeasure, Measure])[]
}

/** The player and one friend side by side, the better number of each pair in Bone Ink, and their matches together. */
export function HeadToHead({ you, friend, measures }: HeadToHeadProps) {
  return (
    <>
      <table className={styles.table}>
        <colgroup>
          <col />
          <col className={styles.figureCol} />
          <col className={styles.figureCol} />
        </colgroup>
        <thead>
          <tr>
            <td aria-hidden="true" />
            <th scope="col">You</th>
            <th scope="col">{friend.player.name}</th>
          </tr>
        </thead>
        <tbody>
          {measures.map(([id, measure]) => {
            const a = you.values[id]
            const b = friend.values[id]
            const aBetter = a !== undefined && b !== undefined && (measure.lowerIsBetter ? a < b : a > b)
            const bBetter = a !== undefined && b !== undefined && (measure.lowerIsBetter ? b < a : b > a)
            return (
              <tr key={id}>
                <th scope="row">{measure.label}</th>
                <td className={cx(aBetter && styles.better, 'num')}>{a === undefined ? '—' : measure.format(a)}</td>
                <td className={cx(bBetter && styles.better, 'num')}>{b === undefined ? '—' : measure.format(b)}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
      <p className={cx(styles.together, 'num')}>
        <Icon name="people" size={18} />
        {friend.together > 0
          ? `Won ${friend.togetherWon} of ${count(friend.together, 'match', 'matches')} together`
          : 'Not played together yet'}
      </p>
    </>
  )
}
