import { Slot } from '../../app/Slot'
import { games } from '../../config/games'
import { useAdapter } from '../../data/hooks'
import { count, duration } from '../../domain/format'
import { playsOf } from '../../domain/library'
import type { Match, Play, Player } from '../../domain/types'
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

interface MatchDetailsProps {
  match: Match
  plays: Readonly<Record<string, Play>>
  player: Player
}

/** One demo's results: its montage, its numbers, its plays. */
export function MatchDetails({ match, plays, player }: MatchDetailsProps) {
  const adapter = useAdapter()
  const viewer = useViewer()
  const list = playsOf(match, plays)
  const montage = match.montage
  const montageVideo = montageItem(match, player)
  const items = list.map((play) => playItem(play, match, player))
  const stats = (games.find(match.gameId)?.matchStats ?? []).flatMap((stat) => {
    const value = stat.read(match.stats)
    return value === undefined ? [] : [{ id: stat.id, label: stat.label, value }]
  })

  const seen = () => {
    if (match.isNew) void adapter.markSeen(match.id)
  }

  const watch = (index: number) => {
    viewer.open(items, index)
    seen()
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
              seen()
            }}
          />
        )}
        <div className={styles.side}>
          {montage && <MontageActions montageId={montage.id} posted={montage.posted} playCount={list.length} />}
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
      <ul className={styles.playGrid} aria-label="Plays">
        {list.map((play, index) => (
          <li key={play.id}>
            <PlayCard play={play} meta={`Round ${play.round} · ${play.weapon}`} onOpen={() => watch(index)} />
          </li>
        ))}
      </ul>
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

function MontageActions({ montageId, posted, playCount }: { montageId: string; posted: boolean; playCount: number }) {
  const [isPosted, toggle] = usePosted(montageId, posted)
  return (
    <div className={styles.montageText}>
      <h4 className="t-title">Your montage</h4>
      <p className="soft">{playCount === 1 ? 'Your play, cut to music.' : `All ${playCount} plays, cut to music.`}</p>
      <div className={styles.buttons}>
        <DownloadButton target={{ kind: 'montage', id: montageId }} />
        <PostButton posted={isPosted} onToggle={toggle} />
      </div>
      <p className={styles.private}>{postedLine(isPosted)}</p>
    </div>
  )
}
