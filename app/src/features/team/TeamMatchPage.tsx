import { useState, type ReactNode } from 'react'
import { useParams } from 'react-router-dom'
import { pathTo } from '../../app/features'
import { useSessionState } from '../../app/session'
import { usePageTitle } from '../../app/usePageTitle'
import { destinations } from '../../config/destinations'
import { games } from '../../config/games'
import { useAdapter } from '../../data/hooks'
import { count, duration } from '../../domain/format'
import { mapName, matchFacts, matchTitle, whereAndWhen } from '../../domain/library'
import {
  coverPlay,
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
import { PageMessage } from '../../parts/PageMessage'
import { PostButton } from '../../parts/PostButton'
import { postedLine } from '../../parts/usePosted'
import { useFailed } from '../../parts/useFailed'
import { BackLink } from '../../ui/BackLink'
import { Button } from '../../ui/Button'
import { CardGrid } from '../../ui/CardGrid'
import { cx } from '../../ui/cx'
import { Facts } from '../../ui/Facts'
import { PlayCard } from '../../ui/PlayCard'
import { Progress } from '../../ui/Progress'
import { RoundStrip } from '../../ui/RoundStrip'
import { Scoreboards } from '../../ui/Scoreboards'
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
    return <PageMessage title="Nothing here." line="This match isn’t one of the team’s." next={{ to: pathTo('team'), label: 'Go to your team' }} />
  }
  return <MatchView team={team} match={match} player={session.player} />
}

/** Every play of the match, in round order, as the viewer opens them. */
function usePlays(team: Team, match: TeamMatch, player: Player) {
  const facts = matchFacts(match)
  const plays = match.plays.flatMap((ref) => {
    const play = team.plays[ref.playId]
    return play ? [play] : []
  })
  const items = plays.map((play): ViewerItem => {
    if (play.by === player.name) return { ...playItem(play, undefined, player), facts }
    const member = team.members.find((m) => m.name === play.by)
    return watchPlayItem(play, facts, { kind: 'team' }, member?.avatar)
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
  const rounds = <Rounds team={team} match={match} onOpen={open} />
  const boards = <Boards team={team} match={match} />
  const grid = <Plays plays={plays} you={player.name} onOpen={open} />
  const montage = <MontagePanel team={team} match={match} plays={plays} you={player.name} />

  // A phone puts what the player came for first: the montage and the plays, then the numbers.
  const order: ReactNode[] = phone ? [head, tiles, montage, grid, rounds, boards] : [head, tiles, rounds, boards, grid, montage]
  return (
    <div className={cx('page', styles.page)}>
      <BackLink to={pathTo('team')} label={team.name} className={styles.back} />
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
  const facts = [mapName(match.gameId, match.mapId), whereAndWhen(match)]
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
            {them && <Crest tag={them.tag} size={52} them />}
            <span className={styles.sideName}>{them?.name ?? 'Opponents'}</span>
          </span>
        </h1>
        <p className={styles.factsPhone}>
          <ResultPill win={isWin(match.score)} />
          <Facts facts={facts} />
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
      <Facts facts={facts} className={styles.facts} />
    </header>
  )
}

// ---------------------------------------------------------------------------- rounds

function Rounds({ team, match, onOpen }: { team: Team; match: TeamMatch; onOpen: (playId: string) => void }) {
  const playIn = new Map(match.plays.map((ref) => [ref.round, team.plays[ref.playId]]))
  const you = team.members.find((m) => m.you)?.name
  return (
    <RoundStrip
      playLabel="A play"
      marks={[
        { label: 'Our first kill', mark: <span className={cx(styles.dot, styles.dotOurs)} /> },
        { label: 'Their first kill', mark: <span className={styles.dot} /> },
      ]}
      halves={halvesOf(match, games.get(match.gameId).roundsPerHalf).map((half) => ({
        ...half,
        side: `${half.side} side`,
        rounds: half.rounds.map((round, i) => {
          const number = half.start + i + 1
          const play = playIn.get(number)
          return {
            number,
            won: round.won,
            said: `Round ${number}, ${round.won ? 'won' : 'lost'}, ${round.firstKill ? 'our first kill' : 'their first kill'}`,
            mark: <span className={cx(styles.dot, round.firstKill && styles.dotOurs)} />,
            play: play && {
              tag: play.tag,
              watch: `Watch ${play.by === you ? 'your' : `${play.by}’s`} play: ${play.title}`,
              onWatch: () => onOpen(play.id),
            },
          }
        }),
      }))}
    />
  )
}

// ---------------------------------------------------------------------------- scoreboards

function Boards({ team, match }: { team: Team; match: TeamMatch }) {
  const you = team.members.find((m) => m.you)?.name
  const rows = (lines: readonly ScoreLine[]) => [...lines].sort((a, b) => b.kills - a.kills).map((line) => ({ ...line, you: line.name === you }))
  return (
    <Scoreboards
      sides={[
        { title: team.name, score: match.score.us, rows: rows(Object.values(match.lines)) },
        { title: match.opponent?.name ?? 'Opponents', score: match.score.them, rows: rows(match.them) },
      ]}
    />
  )
}

// ---------------------------------------------------------------------------- plays and the montage

function Plays({ plays, you, onOpen }: { plays: readonly TeamPlay[]; you: string; onOpen: (playId: string) => void }) {
  return (
    <Section title="Plays" count={plays.length}>
      {plays.length === 0 ? (
        <p className="soft">No plays in this match.</p>
      ) : (
        <CardGrid columns={7} narrow={4}>
          {plays.map((play) => (
            <PlayCard
              key={play.id}
              play={play.by === you ? play : { ...play, best: false }}
              frame={play.by === you ? 'own' : 'none'}
              facts={[play.by === you ? 'You' : play.by, `Round ${play.round}`]}
              onOpen={() => onOpen(play.id)}
            />
          ))}
        </CardGrid>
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
