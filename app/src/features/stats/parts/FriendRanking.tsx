import type { FriendMeasure, FriendRecord } from '../../../domain/stats'
import { count } from '../../../domain/format'
import { cx } from '../../../ui/cx'
import { Avatar } from '../../../ui/Picture'
import { usePhone } from '../../../ui/useMediaQuery'
import { YouTag } from '../../../ui/YouTag'
import type { Measure } from '../measures'
import styles from './Friends.module.css'

interface FriendRankingProps {
  /** Best first for the measure. */
  friends: readonly FriendRecord[]
  measureId: FriendMeasure
  measure: Measure
  picked: string | undefined
  onPick: (playerId: string) => void
}

/** The player and their friends, ranked by one measure; a bar for each, measured against the best. */
export function FriendRanking({ friends, measureId, measure, picked, onPick }: FriendRankingProps) {
  const phone = usePhone()
  const values = friends.map((friend) => friend.values[measureId] ?? 0)
  const best = measure.lowerIsBetter ? Math.min(...values) : Math.max(...values)

  return (
    <ol className={styles.list}>
      {friends.map((friend, i) => {
        const value = friend.values[measureId]
        const text = value === undefined ? '—' : measure.format(value)
        const share = value === undefined || value === 0 ? 0 : measure.lowerIsBetter ? best / value : value / (best || 1)
        const bar = (
          <span aria-hidden="true" className={styles.track}>
            <span className={cx(styles.fill, friend.you && styles.fillYou)} style={{ width: `${(share * 100).toFixed(1)}%` }} />
          </span>
        )
        const matches = <span className={cx(styles.matches, 'num')}>{count(friend.matches, 'match', 'matches')}</span>
        const cells = (
          <>
            <span className={cx(styles.place, 'num')}>{i + 1}</span>
            <Avatar name={friend.player.name} picture={friend.player.avatar} size={phone ? 36 : 44} className={styles.avatar} />
            <span className={styles.who2}>
              <span className={styles.name}>
                <span className={styles.nameText}>{friend.player.name}</span>
                {friend.you && <YouTag />}
              </span>
              {phone ? bar : matches}
            </span>
            {phone ? (
              <span className={styles.figures}>
                <span className={cx(styles.value, 'num')}>{text}</span>
                {matches}
              </span>
            ) : (
              <>
                {bar}
                <span className={cx(styles.value, 'num')}>{text}</span>
              </>
            )}
          </>
        )
        const place = `${i + 1}. ${friend.you ? 'You' : friend.player.name}, ${measure.label} ${text}`
        return (
          <li key={friend.player.id}>
            {friend.you ? (
              <div className={styles.row} role="group" aria-label={place}>
                {cells}
              </div>
            ) : (
              <button
                type="button"
                className={styles.row}
                aria-label={`${place}. Compare with you`}
                {...(phone ? { 'aria-haspopup': 'dialog' as const } : { 'aria-pressed': friend.player.id === picked })}
                onClick={() => onPick(friend.player.id)}
              >
                {cells}
              </button>
            )}
          </li>
        )
      })}
    </ol>
  )
}
