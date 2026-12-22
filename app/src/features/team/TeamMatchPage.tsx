import { useState, type ReactNode, type CSSProperties } from 'react'
import { Link, useParams } from 'react-router-dom'
import { pathTo } from '../../app/features'
import { useSessionState } from '../../app/session'
import { usePageTitle } from '../../app/usePageTitle'
import { destinations } from '../../config/destinations'
import { useAdapter } from '../../data/hooks'
import { count, duration, shortDate } from '../../domain/format'
import { mapName, matchTitle, sourceName } from '../../domain/library'
import {
  coverPlay,
  decimal,
  halvesOf,
  isWin,
  matchTiles,
  montageTicks,
  playersWithPlays,
  teamMontageLength,
  waitForJoin,
  type ScoreLine,
  type Team,
  type TeamMatch,
  type TeamMontage,
  type TeamPlay,
} from '../../domain/team'
import type { Player } from '../../domain/types'
import { DownloadButton } from '../../parts/DownloadButton'
import { Missing } from '../../parts/Missing'
import { PostButton } from '../../parts/PostButton'
import { postedLine } from '../../parts/usePosted'
import { useFailed } from '../../parts/useFailed'
import { Button } from '../../ui/Button'
import { cx } from '../../ui/cx'
import { Icon } from '../../ui/Icon'
import { PlayCard } from '../../ui/PlayCard'
import { Progress } from '../../ui/Progress'
import { Section } from '../../ui/Section'
import { usePhone } from '../../ui/useMediaQuery'
import { useViewer } from '../../viewer/context'
import { playItem } from '../../viewer/items'
import type { ViewerItem } from '../../viewer/types'
import { useTeam, useTeamPosted } from './hooks'
import { watchPlayItem } from './items'
import { montagePeople, teamMontageItem } from './montage'
import { Crest } from './parts/Crest'
import { NoTeam } from './parts/NoTeam'
import { ResultPill } from '../../ui/ResultPill'
import { YouTag } from './parts/Tags'
import { TeamMontageCard } from './parts/TeamMontageCard'
import { Tiles } from '../../ui/Tiles'
import styles from './TeamMatchPage.module.css'

/** One team match, round by round: who played how, the plays, and its montage. */
export default function TeamMatchPage() {
  const { matchId = '' } = useParams()
  const { data: team, error, loading, retry } = useTeam()
  const { session } = useSessionState()
  const match = team?.matches.find((m) => m.matchId === matchId)
  usePageTitle(match ? matchTitle(match) : undefined)

  if (team === undefined) return <Missing waiting={loading} error={error} retry={retry} />
  if (team === null) return <NoTeam />
  if (!match || !session) {
    return (
      <div className={cx('page', styles.missing)}>
        <BackLink team={team} />
        <h1 className="t-headline">This match isn’t one of the team’s.</h1>
      </div>
    )
  }
  return <MatchView team={team} match={match} player={session.player} />
}

function BackLink({ team }: { team: Team }) {
  return (
    <Link to={pathTo('team') ?? '/'} className={styles.back}>
      <Icon name="back" size={16} />
      {team.name}
    </Link>
  )
}

/** Every play of the match, in round order, as the viewer opens them. */
function usePlays(team: Team, match: TeamMatch, player: Player) {
  const line = `${matchTitle(match)} · ${sourceName(match.gameId, match.sourceId)} · ${shortDate(match.playedOn)}`
  const plays = match.plays.flatMap((ref) => {
    const play = team.plays[ref.playId]
    return play ? [play] : []
  })
  const items = plays.map((play): ViewerItem => {
    if (play.by === player.name) return { ...playItem(play, undefined, player), line }
    const member = team.members.find((m) => m.name === play.by)
    return watchPlayItem(play, line, { kind: 'team' }, member?.avatar)
  })
  return { plays, items }
}

function MatchView({ team, match, player }: { team: Team; match: TeamMatch; player: Player }) {
  const phone = usePhone()
  const viewer = useViewer()
  const { plays, items } = usePlays(team, match, player)
  const open = (playId: string) => {
    const index = plays.findIndex((play) => play.id === playId)
    if (index >= 0) viewer.open(items, index)
  }

  const head = <Head team={team} match={match} phone={phone} />
  const tiles = <Tiles tiles={matchTiles(match)} framed className={styles.tiles} />
  const rounds = <Rounds team={team} match={match} onOpen={open} phone={phone} />
  const boards = <Scoreboards team={team} match={match} phone={phone} />
  const grid = <Plays plays={plays} you={player.name} onOpen={open} />
  const montage = <MontagePanel team={team} match={match} plays={plays} you={player.name} />

  // A phone puts what the player came for first: the montage and the plays, then the numbers.
  const order: ReactNode[] = phone ? [head, tiles, montage, grid, rounds, boards] : [head, tiles, rounds, boards, grid, montage]
  return (
    <div className={cx('page', styles.page)}>
      <BackLink team={team} />
      {order.map((part, index) => (
        <div key={index} className={styles.part}>
          {part}
        </div>
      ))}
    </div>
  )
}

// ---------------------------------------------------------------------------- head

function Head({ team, match, phone }: { team: Team; match: TeamMatch; phone: boolean }) {
  const them = match.opponent
  const facts = `${mapName(match.gameId, match.mapId)} · ${sourceName(match.gameId, match.sourceId)} · ${shortDate(match.playedOn)}`
  const score = (
    <span className={cx(styles.score, 'num')}>
      {match.score.us}
      <span aria-hidden="true" className={styles.dash} />
      <span className="visually-hidden"> to </span>
      {match.score.them}
    </span>
  )

  if (phone) {
    return (
      <header className={styles.headPhone}>
        <h1 className={styles.scoreline}>
          <span className={styles.side}>
            <Crest tag={team.tag} size={52} />
            <span className={styles.sideName}>{team.name}</span>
          </span>{' '}
          {score}{' '}
          <span className={styles.side}>
            {them ? <Crest tag={them.tag} size={52} them /> : <span aria-hidden="true" className={styles.noCrest} />}
            <span className={styles.sideName}>{them?.name ?? 'Opponents'}</span>
          </span>
        </h1>
        <p className={styles.factsPhone}>
          <ResultPill win={isWin(match.score)} />
          <span className="num">{facts}</span>
        </p>
      </header>
    )
  }

  return (
    <header className={styles.head}>
      <div className={styles.headRow}>
        <h1 className={styles.scoreline}>
          <Crest tag={team.tag} size={56} />
          <span className={styles.name}>{team.name}</span>{' '}
          {score}
          {them && (
            <>
              {' '}
              <span className={styles.name}>{them.name}</span>
              <Crest tag={them.tag} size={56} them />
            </>
          )}
        </h1>
        <ResultPill win={isWin(match.score)} className={styles.result} />
      </div>
      <p className={cx(styles.facts, 'num')}>{facts}</p>
    </header>
  )
}

// ---------------------------------------------------------------------------- rounds

function Rounds({ team, match, onOpen, phone }: { team: Team; match: TeamMatch; onOpen: (playId: string) => void; phone: boolean }) {
  const legend = (
    <ul className={styles.legend} aria-label="Key">
      <li>
        <span aria-hidden="true" className={cx(styles.keyLine, styles.keyWon)} />
        Won
      </li>
      <li>
        <span aria-hidden="true" className={styles.keyLine} />
        Lost
      </li>
      <li>
        <span aria-hidden="true" className={cx(styles.dot, styles.dotOurs)} />
        Our first kill
      </li>
      <li>
        <span aria-hidden="true" className={styles.dot} />
        Their first kill
      </li>
      <li>
        <span aria-hidden="true" className={styles.keyPlay} />A play
      </li>
    </ul>
  )

  return (
    <Section title="Rounds" size="small" aside={phone ? undefined : legend}>
      {phone && legend}
      <div className={styles.halves}>
        {halvesOf(match).map((half) => (
          <div key={half.label} className={styles.half} style={{ '--rounds': half.rounds.length } as CSSProperties}>
            <div className={cx(styles.halfHead, 'num')}>
              <span>
                {half.label} · {half.side}
              </span>
              <span>
                {half.won}–{half.lost}
              </span>
            </div>
            <ol className={styles.rounds} start={half.start + 1}>
              {half.rounds.map((round, index) => {
                const number = half.start + index + 1
                const ref = match.plays.find((r) => r.round === number)
                const play = ref ? team.plays[ref.playId] : undefined
                const by = play ? (team.members.find((m) => m.name === play.by)?.you ? 'You' : play.by) : ''
                const said = `Round ${number}, ${round.won ? 'won' : 'lost'}, ${round.firstKill ? 'our first kill' : 'their first kill'}`
                const marks = (
                  <>
                    <span aria-hidden="true" className={cx(styles.number, 'num')}>
                      {number}
                    </span>
                    <span aria-hidden="true" className={cx(styles.dot, round.firstKill && styles.dotOurs)} />
                    <span aria-hidden="true" className={cx(styles.keyLine, round.won && styles.keyWon)} />
                  </>
                )
                return (
                  <li key={number} className={cx(styles.round, play && styles.withPlay)}>
                    {play ? (
                      <button type="button" className={styles.roundButton} onClick={() => onOpen(play.id)} aria-label={`${said}. Watch ${by === 'You' ? 'your' : `${by}’s`} play: ${play.title}`}>
                        {marks}
                        {!phone && <span className={styles.tag}>{play.tag}</span>}
                      </button>
                    ) : (
                      <span className={styles.roundBody}>
                        {marks}
                        <span className="visually-hidden">{said}</span>
                      </span>
                    )}
                  </li>
                )
              })}
            </ol>
          </div>
        ))}
      </div>
    </Section>
  )
}

// ---------------------------------------------------------------------------- scoreboards

function Scoreboards({ team, match, phone }: { team: Team; match: TeamMatch; phone: boolean }) {
  const ours = Object.values(match.lines).sort((a, b) => b.kills - a.kills)
  const theirs = [...match.them].sort((a, b) => b.kills - a.kills)
  const you = team.members.find((m) => m.you)?.name
  return (
    <div className={styles.boards}>
      <Scoreboard title={team.name} score={match.score.us} lines={ours} you={you} phone={phone} />
      <Scoreboard title={match.opponent?.name ?? 'Opponents'} score={match.score.them} lines={theirs} phone={phone} />
    </div>
  )
}

function Scoreboard({ title, score, lines, you, phone }: { title: string; score: number; lines: readonly ScoreLine[]; you?: string | undefined; phone: boolean }) {
  return (
    <section className={styles.board} aria-label={`${title}, ${score}`}>
      <div className={styles.boardHead}>
        <h2 className="t-title-sm">{title}</h2>
        <span aria-hidden="true" className={cx(styles.boardScore, 'num')}>
          {score}
        </span>
      </div>
      <table className={styles.table}>
        <thead>
          <tr>
            <th scope="col">Player</th>
            <th scope="col">K</th>
            <th scope="col">D</th>
            {!phone && <th scope="col">A</th>}
            <th scope="col">ADR</th>
            {!phone && (
              <>
                <th scope="col">HS</th>
                <th scope="col">KAST</th>
              </>
            )}
            <th scope="col">Rating</th>
          </tr>
        </thead>
        <tbody>
          {lines.map((line) => {
            const mine = line.name === you
            return (
              <tr key={line.name} className={cx(mine && styles.you)}>
                <th scope="row">
                  <span className={styles.who}>
                    {line.name}
                    {mine && !phone && <YouTag />}
                  </span>
                </th>
                <td className="num">{line.kills}</td>
                <td className="num">{line.deaths}</td>
                {!phone && <td className="num">{line.assists}</td>}
                <td className="num">{line.adr}</td>
                {!phone && (
                  <>
                    <td className="num">{line.headshots}%</td>
                    <td className="num">{line.kast}%</td>
                  </>
                )}
                <td className={cx('num', styles.rating)}>{decimal(line.rating)}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </section>
  )
}

// ---------------------------------------------------------------------------- plays and the montage

function Plays({ plays, you, onOpen }: { plays: readonly TeamPlay[]; you: string; onOpen: (playId: string) => void }) {
  return (
    <Section title="Plays" count={plays.length}>
      {plays.length === 0 ? (
        <p className="soft">No plays in this match.</p>
      ) : (
        <ul className={styles.playGrid}>
          {plays.map((play) => (
            <li key={play.id}>
              <PlayCard
                play={play.by === you ? play : { ...play, best: false }}
                frame={play.by === you ? 'own' : 'none'}
                meta={`${play.by === you ? 'You' : play.by} · Round ${play.round}`}
                onOpen={() => onOpen(play.id)}
              />
            </li>
          ))}
        </ul>
      )}
    </Section>
  )
}

function MontagePanel({ team, match, plays, you }: { team: Team; match: TeamMatch; plays: readonly TeamPlay[]; you: string }) {
  const adapter = useAdapter()
  const failed = useFailed()
  const viewer = useViewer()
  const [asking, setAsking] = useState(false)
  const made = team.montages.find((m) => m.matchIds.length === 1 && m.matchIds[0] === match.matchId)
  const players = playersWithPlays(match.plays, team.members.map((m) => m.name))
  if (plays.length < 2) return null

  const make = () => {
    setAsking(true)
    adapter.team
      .makeMatchMontage(match.matchId)
      .catch(failed('The montage didn’t start. Try again.'))
      .finally(() => setAsking(false))
  }

  if (made) return <MadeMontage team={team} montage={made} onOpen={() => viewer.open([teamMontageItem(team, made)], 0)} you={you} />

  const cover = coverPlay(plays, you)
  return (
    <section aria-labelledby="match-montage" className={styles.montagePanel}>
      <TeamMontageCard
        picture={cover?.picture ?? match.picture}
        durationSec={teamMontageLength(plays)}
        people={montagePeople(team, { players })}
        you={you}
        label={`The montage of this match: ${count(plays.length, 'play')}, about ${duration(teamMontageLength(plays))}`}
        className={styles.montageCard}
      />
      <div className={styles.montageText}>
        <h2 id="match-montage" className="t-title-sm">
          Montage
        </h2>
        <p className="soft">
          {count(plays.length, 'play')} from {count(players.length, 'player')}.
        </p>
        <Button variant="next" size="lg" onClick={make} disabled={asking} className={styles.make}>
          Make the montage
        </Button>
      </div>
    </section>
  )
}

function MadeMontage({ team, montage, onOpen, you }: { team: Team; montage: TeamMontage; onOpen: () => void; you: string }) {
  const adapter = useAdapter()
  const [posted, toggle] = useTeamPosted(montage.id, montage.posted, (id, next) => adapter.team.setTeamMontagePosted(id, next))
  const cutting = montage.status === 'cutting'
  const waiting = team.members.filter((m) => m.status === 'invited' && montage.players.includes(m.name)).map((m) => m.name)

  return (
    <section aria-labelledby="match-montage" className={styles.montagePanel}>
      <TeamMontageCard
        picture={montage.picture}
        durationSec={montage.durationSec}
        people={montagePeople(team, montage)}
        you={you}
        ticks={montageTicks(montage.playIds.length)}
        label={cutting ? `The montage, being cut` : `Watch ${montage.title}, ${count(montage.playIds.length, 'play')}, ${duration(montage.durationSec)}`}
        onOpen={onOpen}
        cutting={cutting}
        className={styles.montageCard}
      />
      <div className={styles.montageText}>
        <h2 id="match-montage" className="t-title-sm">
          {cutting ? 'Montage' : montage.title}
        </h2>
        {cutting ? (
          <div className={styles.cutting}>
            <Progress label={`Cutting ${count(montage.playIds.length, 'play')}…`} value={montage.progress} />
          </div>
        ) : (
          <>
            <p className="soft">
              {count(montage.playIds.length, 'play')} from {count(montage.players.length, 'player')}.
            </p>
            <div className={styles.buttons}>
              <DownloadButton target={{ kind: 'montage', id: montage.id }} />
              {waiting.length > 0 ? (
                <Button disabled>{destinations.get('community').post}</Button>
              ) : (
                <PostButton posted={posted} onToggle={toggle} />
              )}
            </div>
            <p className={styles.note}>{waiting.length > 0 ? waitForJoin(waiting) : postedLine(posted)}</p>
          </>
        )}
      </div>
    </section>
  )
}
