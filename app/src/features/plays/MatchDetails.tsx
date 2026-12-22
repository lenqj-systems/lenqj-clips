import { Slot } from '../../app/Slot'
import { games } from '../../config/games'
import { count, duration } from '../../domain/format'
import { playsOf, roundFacts } from '../../domain/library'
import type { Match, Montage, Play, Player } from '../../domain/types'
import { DownloadButton } from '../../parts/DownloadButton'
import { PostButton } from '../../parts/PostButton'
import { postedLine, usePosted } from '../../parts/usePosted'
import { Icon } from '../../ui/Icon'
import { Keyline } from '../../ui/Keyline'
import { Frame, Picture } from '../../ui/Picture'
import { Pill } from '../../ui/Pill'
import { PlayCard } from '../../ui/PlayCard'
import { useViewer } from '../../viewer/context'
import { montageItem, playItem } from '../../viewer/items'
import styles from './PlaysPage.module.css'
import { useMarkSeen } from './useMarkSeen'

interface MatchDetailsProps {
  match: Match
  plays: Readonly<Record<string, Play>>
  player: Player
}

/** One demo's results: its montage, its numbers, its plays. */
export function MatchDetails({ match, plays, player }: MatchDetailsProps) {
  const viewer = useViewer()
  const seen = useMarkSeen()
  const list = playsOf(match, plays)
  const montage = match.montage
  const montageVideo = montageItem(match, player)
  const items = list.map((play) => playItem(play, match, player))
  const game = games.find(match.gameId)
  const stats = (game?.matchStats ?? []).flatMap((stat) => {
    const value = stat.read(match.stats)
    return value === undefined ? [] : [{ id: stat.id, label: stat.label, value }]
  })

  const watch = (index: number) => {
    viewer.open(items, index)
    seen(match)
  }

  return (
    <div className={styles.details}>
      <div className={montage ? styles.summaryRow : undefined}>
        {montage && montageVideo && (
          <MontageCard
            match={match}
            list={list}
            onWatch={() => {
              viewer.open([montageVideo], 0)
              seen(match)
            }}
          />
        )}
        <div className={styles.side}>
          {montage && <MontageActions montage={montage} playCount={list.length} />}
          {stats.length > 0 && (
            <dl className={styles.stats}>
              {stats.map((stat) => (
                <div key={stat.id} className={styles.stat}>
                  <dt>{stat.label}</dt>
                  <dd className="num">{stat.value}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      </div>
      {list.length > 0 ? (
        <ul className={styles.playGrid} aria-label="Plays">
          {list.map((play, index) => (
            <li key={play.id}>
              <PlayCard play={play} facts={roundFacts(play)} onOpen={() => watch(index)} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="soft">No plays in this one. {game?.playRule}</p>
      )}
      <Slot name="matchSection" props={{ match, plays, player }} />
    </div>
  )
}

function MontageCard({ match, list, onWatch }: { match: Match; list: readonly Play[]; onWatch: () => void }) {
  const montage = match.montage
  if (!montage) return null
  const cuts = cutPoints(list)

  return (
    <button
      type="button"
      className={styles.montage}
      onClick={onWatch}
      aria-label={`Watch your montage, ${count(list.length, 'play', 'plays')}, ${duration(montage.durationSec)}`}
    >
      <Keyline>
        <Frame ratio="16 / 9" radius={11}>
          <Picture picture={montage.picture} alt="" />
          <span aria-hidden="true" className={styles.montageShade} />
          <span aria-hidden="true" className={styles.montagePlay}>
            <Icon name="play" size={20} />
          </span>
          <Pill numeric className={styles.montageLength}>
            {duration(montage.durationSec)}
          </Pill>
          <span aria-hidden="true" className={styles.ticks}>
            {cuts.map((cut, index) => (
              <span key={index} className={styles.tick} style={{ left: `${cut * 100}%` }} />
            ))}
          </span>
        </Frame>
      </Keyline>
    </button>
  )
}

/** Where each play ends in the montage, as a share of its length: the marks on its line. */
function cutPoints(list: readonly Play[]): number[] {
  const total = list.reduce((sum, play) => sum + play.durationSec, 0)
  if (!total) return []
  const ends = list.slice(0, -1).reduce<number[]>((found, play) => [...found, (found.at(-1) ?? 0) + play.durationSec], [])
  return ends.map((end) => end / total)
}

function MontageActions({ montage, playCount }: { montage: Montage; playCount: number }) {
  const [isPosted, toggle] = usePosted({ kind: 'montage', id: montage.id }, montage.posted)
  const plays = playCount === 1 ? 'Your play' : `All ${playCount} plays`
  const together = playCount === 1 ? 'Your play, ready to share.' : `${plays} in one video.`
  return (
    <div className={styles.montageText}>
      <h3 className="t-title">Your montage</h3>
      <p className="soft">{montage.music ? `${plays}, cut to music.` : together}</p>
      <div className={styles.buttons}>
        <DownloadButton target={{ kind: 'montage', id: montage.id }} video={montage.video} />
        <PostButton posted={isPosted} onToggle={toggle} />
      </div>
      <p className={styles.private}>{postedLine(isPosted)}</p>
    </div>
  )
}
