import { useState } from 'react'
import { useSessionState } from '../../app/session'
import type { FriendMeasure, FriendRecord } from '../../domain/stats'
import { DidNotLoad } from '../../parts/DidNotLoad'
import { Button } from '../../ui/Button'
import { Chips } from '../../ui/Chips'
import { cx } from '../../ui/cx'
import { Avatar } from '../../ui/Picture'
import { Sheet } from '../../ui/Sheet'
import { usePhone } from '../../ui/useMediaQuery'
import { FRIEND_MEASURES } from './measures'
import { FriendRanking } from './parts/FriendRanking'
import styles from './parts/Friends.module.css'
import { HeadToHead } from './parts/HeadToHead'
import panel from './parts/Panel.module.css'
import { StatsEmpty, StatsFrame, StatsQuiet } from './StatsFrame'
import { useFriends, useStatsGame } from './useStats'

/** Friends: the player ranked with the friends who follow them back, and any one of them beside the player. */
export default function StatsFriendsPage() {
  const { session } = useSessionState()
  const game = useStatsGame()
  const friends = useFriends(game)
  const phone = usePhone()
  const [measureId, setMeasureId] = useState<FriendMeasure>('rating')
  const [picked, setPicked] = useState<string>()
  const [sheet, setSheet] = useState(false)

  const body = () => {
    if (friends.error !== undefined && !friends.data) return <DidNotLoad what="Your friends" retry={friends.retry} />
    if (friends.loading || !session) return null
    const all = friends.data?.friends ?? []
    const you = all.find((friend) => friend.you)
    if (!you) return <StatsEmpty />

    const entry = FRIEND_MEASURES.find(([id]) => id === measureId) ?? FRIEND_MEASURES[0]
    if (!entry) return null
    const [, measure] = entry
    const value = (friend: FriendRecord) => friend.values[measureId]
    const ranked = [...all].sort((a, b) => {
      const x = value(a)
      const y = value(b)
      if (x === undefined || y === undefined) return x === undefined ? (y === undefined ? 0 : 1) : -1
      return measure.lowerIsBetter ? x - y : y - x
    })
    const others = ranked.filter((friend) => !friend.you)
    const friend = others.find((f) => f.player.id === picked) ?? others[0]

    return (
      <>
        <div className={styles.filters}>
          <Chips
            label="Compare by"
            size="sm"
            scroll={phone}
            options={FRIEND_MEASURES.map(([id, m]) => ({ value: id, label: m.label }))}
            value={measureId}
            onChange={setMeasureId}
          />
          <p className={styles.who}>Players who follow you back</p>
        </div>
        {others.length === 0 ? (
          <StatsQuiet>Friends who follow you back show up here.</StatsQuiet>
        ) : (
          <div className={styles.layout}>
            <section aria-labelledby="stats-friends" className={cx(panel.panel, styles.ranking)}>
              <h2 id="stats-friends" className="visually-hidden">
                Friends by {measure.label}
              </h2>
              <FriendRanking
                friends={ranked}
                measureId={measureId}
                measure={measure}
                picked={friend?.player.id}
                onPick={(id) => {
                  setPicked(id)
                  if (phone) setSheet(true)
                }}
              />
            </section>
            {phone ? (
              <p className={styles.note}>Tap a friend to compare.</p>
            ) : (
              friend && (
                <section aria-labelledby="stats-versus" className={cx(panel.panel, styles.versus)}>
                  <div className={styles.versusHead}>
                    <Avatar name={friend.player.name} picture={friend.player.avatar} size={44} className={styles.avatar} />
                    <h2 id="stats-versus">You vs {friend.player.name}</h2>
                  </div>
                  <HeadToHead you={you} friend={friend} measures={FRIEND_MEASURES} />
                </section>
              )
            )}
          </div>
        )}
        {phone && friend && (
          <Sheet open={sheet} onClose={() => setSheet(false)} title={`You vs ${friend.player.name}`}>
            <div className={styles.inSheet}>
              <HeadToHead you={you} friend={friend} measures={FRIEND_MEASURES} />
            </div>
            <Button block className={styles.done} onClick={() => setSheet(false)}>
              Done
            </Button>
          </Sheet>
        )}
      </>
    )
  }

  return <StatsFrame title="Stats · Friends">{body()}</StatsFrame>
}
