import { useState, type CSSProperties } from 'react'
import { useParams } from 'react-router-dom'
import { pathTo } from '../../app/features'
import { useSessionState } from '../../app/session'
import { usePageTitle } from '../../app/usePageTitle'
import { games } from '../../config/games'
import { useAdapter, useLibrary } from '../../data/hooks'
import { amount, count, duration, score } from '../../domain/format'
import { matchTitle, whereAndWhen } from '../../domain/library'
import { type Drafts, type MatchKills, type RoundKill, type StudioRound, cutLength } from '../../domain/studio'
import type { Library, Match, Player } from '../../domain/types'
import { useFailed } from '../../parts/useFailed'
import { Button, ButtonLink, IconButton } from '../../ui/Button'
import { Chips } from '../../ui/Chips'
import { cx } from '../../ui/cx'
import { Facts } from '../../ui/Facts'
import { Icon } from '../../ui/Icon'
import { MapPlan } from '../../ui/MapPlan'
import { Frame, Picture } from '../../ui/Picture'
import { Pill } from '../../ui/Pill'
import { Sheet } from '../../ui/Sheet'
import { usePhone } from '../../ui/useMediaQuery'
import { useViewer } from '../../viewer/context'
import { playItem } from '../../viewer/items'
import { useDrafts, useMatchKills } from './hooks'
import { BackLink } from './parts/BackLink'
import { Dock } from './parts/Dock'
import parts from './parts/parts.module.css'
import styles from './Studio.module.css'
import { setupPath } from './videoRef'

const PIPS = 5

/** Pick any kills from one match: rounds, the map, the round's kills, and the cut so far. */
export default function StudioMatchPage() {
  const { matchId = '' } = useParams()
  const { session } = useSessionState()
  const library = useLibrary()
  const kills = useMatchKills(matchId)
  const drafts = useDrafts()
  const match = library.data?.matches.find((m) => m.id === matchId)
  usePageTitle(match ? matchTitle(match) : undefined)
  const back = `${pathTo('studio') ?? '/'}?tab=match`

  if (!session) return null
  if ((library.data && !match) || (kills.data === undefined && !kills.loading)) {
    return (
      <div className="page">
        <header className={parts.head}>
          <BackLink to={back} label="Studio" />
          <h1 className="t-headline">No match here</h1>
          <p className="soft">It may have been removed with its demo.</p>
        </header>
      </div>
    )
  }
  if (!match || !kills.data || !drafts.data || !library.data) return null
  return <Picker match={match} kills={kills.data} drafts={drafts.data} library={library.data} player={session.player} back={back} />
}

interface PickerProps {
  match: Match
  kills: MatchKills
  drafts: Drafts
  library: Library
  player: Player
  back: string
}

function firstRoundWithKills(kills: MatchKills, picked: ReadonlySet<string>): number {
  const withPick = kills.rounds.find((round) => round.kills.some((kill) => picked.has(kill.id)))
  return (withPick ?? kills.rounds.find((round) => round.kills.length > 0))?.n ?? 1
}

function Picker({ match, kills, drafts, library, player, back }: PickerProps) {
  const adapter = useAdapter()
  const failed = useFailed()
  const viewer = useViewer()
  const phone = usePhone()
  const cut = drafts.cuts[match.id] ?? { killIds: [], music: drafts.music[0]?.id ?? '' }
  const picked = new Set(cut.killIds)
  const [open, setOpen] = useState(() => firstRoundWithKills(kills, picked))
  const [sheet, setSheet] = useState(false)

  const game = games.find(match.gameId)
  const map = game?.maps.find(match.mapId)
  const perHalf = game?.roundsPerHalf ?? 12
  const round = kills.rounds.find((r) => r.n === open)
  const save = (ids: Iterable<string>, music = cut.music) =>
    adapter.studio.setCut(match.id, [...ids], music).catch(failed('That didn’t save. Try again.'))
  const toggle = (id: string) => {
    const next = new Set(picked)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    void save(next)
  }
  const setRound = (r: StudioRound, on: boolean) => {
    const next = new Set(picked)
    r.kills.forEach((kill) => (on ? next.add(kill.id) : next.delete(kill.id)))
    void save(next)
  }

  const cutRounds = kills.rounds.filter((r) => r.kills.some((kill) => picked.has(kill.id)))
  const cutKills = cutRounds.flatMap((r) => r.kills.filter((kill) => picked.has(kill.id)))
  const length = cutLength(cutRounds.length, cutKills.length)
  const summary = cutKills.length > 0 ? [count(cutKills.length, 'kill'), duration(length)] : ['No kills yet']
  const halves = [
    { name: 'First half', rounds: kills.rounds.filter((r) => r.n <= perHalf) },
    { name: 'Second half', rounds: kills.rounds.filter((r) => r.n > perHalf && r.n <= perHalf * 2) },
    { name: 'Overtime', rounds: kills.rounds.filter((r) => r.n > perHalf * 2) },
  ].filter((half) => half.rounds.length > 0)

  const next =
    cutKills.length >= 2 ? (
      <ButtonLink to={setupPath({ kind: 'cut', matchId: match.id })} variant="next" size="lg" block iconEnd="arrow">
        Next
      </ButtonLink>
    ) : (
      <Button variant="next" size="lg" block disabled iconEnd="arrow">
        Next
      </Button>
    )

  const cutList = (
    <>
      {cutRounds.length === 0 ? (
        <p className={parts.empty}>
          <strong>Pick 2 or more kills</strong>
          They play in match order.
        </p>
      ) : (
        <ul className={styles.slots} aria-label="Your cut">
          {cutRounds.map((r) => {
            const mine = r.kills.filter((kill) => picked.has(kill.id))
            const play = r.playId ? library.plays[r.playId] : undefined
            return (
              <li key={r.n} className={parts.row}>
                <span className={parts.thumb}>
                  <Frame ratio="16 / 9" radius={6}>
                    <Picture picture={play?.picture ?? match.picture} alt="" />
                  </Frame>
                </span>
                <span className={parts.rowText}>
                  <span className={parts.rowTitle}>Round {r.n}</span>
                  <Facts facts={[count(mine.length, 'kill'), [...new Set(mine.map((kill) => kill.weapon))].join(', ')]} className={parts.rowFacts} />
                </span>
                <IconButton icon="x" label={`Take round ${r.n} out`} className={styles.smallIcon} iconSize={16} onClick={() => setRound(r, false)} />
              </li>
            )
          })}
        </ul>
      )}
      <div>
        <p className={styles.groupName}>Music</p>
        <Chips
          label="Music"
          options={drafts.music.map((m) => ({ value: m.id, label: m.name }))}
          value={cut.music}
          onChange={(value) => void save(picked, value)}
          scroll={phone}
        />
      </div>
    </>
  )

  return (
    <div className="page">
      <header className={parts.head}>
        <BackLink to={back} label="Studio" />
        <h1 className="t-headline">{matchTitle(match)}</h1>
        <Facts facts={[whereAndWhen(match), amount(match.stats.kills, 'kill')]} className={parts.headFacts} />
      </header>

      <div className={cx(styles.split, styles.splitPick)}>
        <div className={styles.main}>
          <div className={styles.strip} role="group" aria-label="Rounds">
            {halves.map((half) => (
              <div key={half.name} className={styles.half} style={{ '--rounds': half.rounds.length } as CSSProperties}>
                <div className={`${styles.halfHead} num`}>
                  <span>{half.name}</span>
                  <span>
                    {score(half.rounds.filter((r) => r.won).length, half.rounds.filter((r) => !r.won).length)}
                  </span>
                </div>
                <div className={styles.rounds}>
                  {half.rounds.map((r) => (
                    <RoundButton key={r.n} round={r} picked={picked} open={r.n === open} onOpen={() => setOpen(r.n)} />
                  ))}
                </div>
              </div>
            ))}
          </div>
          <ul className={styles.legend} aria-label="What the marks mean">
            <li>
              <span className={styles.pip} data-k="cut" /> In your cut
            </li>
            <li>
              <span className={styles.pip} data-k="kill" /> Your kills
            </li>
            <li>
              <span className={styles.result} data-won="true" /> Won
            </li>
            <li>
              <span className={styles.result} /> Lost
            </li>
            <li>
              <span className={styles.playMark} /> Your play
            </li>
          </ul>

          {round && (
            <div className={styles.matchBody}>
              <div className={styles.mapBox}>
                {map?.plan ? (
                  <MapPlan
                    label={`${map.name}, round ${round.n}`}
                    zones={map.plan}
                    picked={busiestZone(round)}
                    names={phone ? 'picked' : 'all'}
                    markers={kills.rounds
                      .filter((r) => r.n !== round.n)
                      .flatMap((r) => r.kills)
                      .filter((kill) => kill.x !== undefined && kill.y !== undefined)
                      .map((kill) => ({ id: kill.id, x: kill.x ?? 0, y: kill.y ?? 0, className: styles.dot }))}
                  >
                    {round.kills.map((kill) =>
                      kill.x === undefined || kill.y === undefined ? null : (
                        <button
                          key={kill.id}
                          type="button"
                          className={styles.marker}
                          style={{ left: `${kill.x}%`, top: `${kill.y}%` }}
                          aria-pressed={picked.has(kill.id)}
                          aria-label={`Kill ${kill.n}: ${kill.victim}, ${kill.area}`}
                          onClick={() => toggle(kill.id)}
                        >
                          {kill.n}
                        </button>
                      ),
                    )}
                  </MapPlan>
                ) : (
                  <ul className={styles.areaList} aria-label="Where this round's kills were">
                    {[...new Set(round.kills.map((kill) => kill.area))].map((area) => (
                      <li key={area}>
                        <Pill>{area}</Pill>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <section aria-labelledby="round-title">
                <div className={styles.roundHead}>
                  <h2 id="round-title" className={styles.roundTitle}>
                    Round {round.n}
                    <span>
                      {round.won ? 'Won' : 'Lost'} on {round.side} side
                    </span>
                  </h2>
                  {round.kills.length > 0 &&
                    (round.kills.every((kill) => picked.has(kill.id)) ? (
                      <Button variant="tonal" size="sm" onClick={() => setRound(round, false)}>
                        Remove all
                      </Button>
                    ) : (
                      <Button variant="tonal" size="sm" onClick={() => setRound(round, true)}>
                        Add all
                      </Button>
                    ))}
                </div>
                {round.playId && library.plays[round.playId] && (
                  <button
                    type="button"
                    className={styles.playLink}
                    onClick={() => {
                      const play = library.plays[round.playId ?? '']
                      if (play) viewer.open([playItem(play, match, player)], 0)
                    }}
                  >
                    <Pill>{library.plays[round.playId]?.tag}</Pill>
                    <Icon name="play" size={14} />
                    {library.plays[round.playId]?.title}
                  </button>
                )}
                {round.kills.map((kill) => (
                  <KillRow key={kill.id} kill={kill} on={picked.has(kill.id)} onToggle={() => toggle(kill.id)} />
                ))}
              </section>
            </div>
          )}
        </div>

        {phone ? (
          <>
            <Dock label="Your cut">
              <div className={parts.makeRow}>
                <Button variant="tonal" onClick={() => setSheet(true)} aria-haspopup="dialog">
                  <Facts facts={summary} className={styles.dockFacts} />
                </Button>
                <span className={styles.dockNext}>{next}</span>
              </div>
            </Dock>
            <Sheet open={sheet} onClose={() => setSheet(false)} title="Your cut">
              <div className={styles.groups}>{cutList}</div>
            </Sheet>
          </>
        ) : (
          <aside className={styles.aside} aria-label="Your cut">
            <section className={parts.panel}>
              <div className={parts.panelHead}>
                <h2 className={parts.panelTitle}>Your cut</h2>
                {cutKills.length > 0 && (
                  <button type="button" className={parts.textButton} onClick={() => void save([])}>
                    Clear
                  </button>
                )}
              </div>
              {cutList}
              <Facts facts={summary} layout="ends" className={styles.summary} />
              {next}
            </section>
          </aside>
        )}
      </div>
    </div>
  )
}

/** The area with most of the round's kills: drawn in Bone Ink on the plan. */
function busiestZone(round: StudioRound): string | undefined {
  const tally = new Map<string, number>()
  round.kills.forEach((kill) => kill.zoneId && tally.set(kill.zoneId, (tally.get(kill.zoneId) ?? 0) + 1))
  return [...tally].sort((a, b) => b[1] - a[1])[0]?.[0]
}

function RoundButton({ round, picked, open, onOpen }: { round: StudioRound; picked: ReadonlySet<string>; open: boolean; onOpen: () => void }) {
  const inCut = round.kills.filter((kill) => picked.has(kill.id)).length
  const label = [
    `Round ${round.n}`,
    round.won ? 'won' : 'lost',
    count(round.kills.length, 'kill'),
    inCut ? `${inCut} in your cut` : '',
    round.playId ? 'your play' : '',
  ]
    .filter(Boolean)
    .join(', ')
  return (
    <button type="button" className={styles.round} aria-pressed={open} aria-label={label} disabled={round.kills.length === 0} onClick={onOpen}>
      {round.n}
      <span className={styles.pips} aria-hidden="true">
        {Array.from({ length: PIPS }, (_, i) => {
          const kill = round.kills[i]
          return <span key={i} className={styles.pip} data-k={kill ? (picked.has(kill.id) ? 'cut' : 'kill') : undefined} />
        })}
      </span>
      <span className={styles.result} data-won={round.won} aria-hidden="true" />
      <span className={styles.playMark} data-none={!round.playId} aria-hidden="true" />
    </button>
  )
}

function KillRow({ kill, on, onToggle }: { kill: RoundKill; on: boolean; onToggle: () => void }) {
  return (
    <button type="button" className={styles.killRow} aria-pressed={on} onClick={onToggle}>
      <span className={styles.killNo}>{kill.n}</span>
      <span className={styles.killText}>
        <span className={parts.rowTitle}>{kill.weapon}</span>
        <span className={parts.rowMeta}>{kill.victim}</span>
        <span className={styles.killWhere}>{kill.area}</span>
        {kill.headshot && <span className={parts.rowMeta}>Headshot</span>}
      </span>
      <span className={styles.check} aria-hidden="true">
        {on && <Icon name="check" size={14} stroke={2.4} />}
      </span>
    </button>
  )
}
