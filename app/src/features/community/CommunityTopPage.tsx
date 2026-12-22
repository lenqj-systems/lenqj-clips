import { useState } from 'react'
import { useSessionState } from '../../app/session'
import { games } from '../../config/games'
import type { WeekClip } from '../../domain/social'
import type { PlayKindId } from '../../domain/types'
import { Chips, type ChipOption } from '../../ui/Chips'
import { ClipCard } from '../../ui/ClipCard'
import { Section } from '../../ui/Section'
import { usePhone } from '../../ui/useMediaQuery'
import { CommunityFrame } from './parts/CommunityFrame'
import { FeatureCard } from './parts/FeatureCard'
import { RankedRow } from './parts/RankedRow'
import { useOpenClips } from './parts/useOpenClips'
import { useWeek } from './useSocial'
import { kindLabel, repFacts } from './words'
import styles from './CommunityTopPage.module.css'

const ALL = 'all'
/** The places listed beside No. 1. */
const LISTED = 6

/** All, then every kind of play posted this week, in the game's order, each with how many clips it has. */
function kindOptions(clips: readonly WeekClip[]): ChipOption<string>[] {
  const counts = new Map<PlayKindId, number>()
  for (const { kinds } of clips) for (const kind of kinds) counts.set(kind, (counts.get(kind) ?? 0) + 1)
  const gameId = clips[0]?.clip.gameId
  const order = games.find(gameId)?.playKinds.list() ?? []
  return [
    { value: ALL, label: 'All', count: clips.length },
    ...order.flatMap((kind) => {
      const n = counts.get(kind.id)
      return n ? [{ value: kind.id, label: kind.plural, count: n }] : []
    }),
  ]
}

/** This week's posted plays ranked by +rep, one kind at a time, and last week's winners. */
export default function CommunityTopPage() {
  const { data } = useWeek()
  const { session } = useSessionState()
  const phone = usePhone()
  const open = useOpenClips()
  const [chosen, setChosen] = useState<string>(ALL)

  const week = data?.clips ?? []
  const options = kindOptions(week)
  // A kind with nothing left in it falls back to All.
  const kind = options.some((option) => option.value === chosen) ? chosen : ALL
  const ranked = (kind === ALL ? week : week.filter((entry) => entry.kinds.includes(kind))).map((entry) => entry.clip)
  const [first, ...rest] = ranked
  const isMine = (creatorId: string) => creatorId === session?.player.id
  const best = ranked.findIndex((clip) => isMine(clip.creator.id))
  const pinned = best >= LISTED ? ranked[best] : undefined
  const lastWeek = data?.lastWeek ?? []

  return (
    <CommunityFrame>
      {data && (
        <div className={styles.page}>
          {first ? (
            <div>
              <div className={styles.toolbar}>
                <Chips label="Kind of play" options={options} value={kind} onChange={setChosen} scroll={phone} />
                <p className={styles.note}>Ranked by +rep. New week on Monday.</p>
              </div>
              <div className={styles.top}>
                <FeatureCard
                  clip={first}
                  facts={repFacts(first)}
                  badge="No. 1 this week"
                  own={isMine(first.creator.id)}
                  onOpen={() => open(ranked, 0)}
                />
                <div className={styles.side}>
                  <ol className={styles.rows} start={2}>
                    {rest.slice(0, LISTED - 1).map((clip, index) => (
                      <li key={clip.id}>
                        <RankedRow clip={clip} rank={index + 2} own={isMine(clip.creator.id)} onOpen={() => open(ranked, index + 1)} />
                      </li>
                    ))}
                  </ol>
                  {pinned && (
                    <div className={styles.pinned}>
                      <p className={styles.pinnedLabel}>Your best this week</p>
                      <RankedRow clip={pinned} rank={best + 1} own onOpen={() => open(ranked, best)} />
                    </div>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <p className={styles.empty}>Nothing posted this week yet.</p>
          )}

          {lastWeek.length > 0 && (
            <Section title="Last week">
              <div className={styles.lastWeek}>
                {lastWeek.map(({ playKind, clip }, index) => (
                  <ClipCard
                    key={clip.id}
                    clip={clip}
                    badge={`${kindLabel(clip.gameId, playKind)} of the week`}
                    own={isMine(clip.creator.id)}
                    facts={repFacts(clip)}
                    onOpen={() =>
                      open(
                        lastWeek.map((winner) => winner.clip),
                        index,
                      )
                    }
                  />
                ))}
              </div>
            </Section>
          )}
        </div>
      )}
    </CommunityFrame>
  )
}
