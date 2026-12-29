import { useState, type ReactNode } from 'react'
import { useParams } from 'react-router-dom'
import { pathTo } from '../../app/features'
import { usePageTitle } from '../../app/usePageTitle'
import { games } from '../../config/games'
import { useAdapter } from '../../data/hooks'
import { count, duration, known } from '../../domain/format'
import { mapName, matchFacts, matchTitle, whereAndWhen } from '../../domain/library'
import { outcomeOf } from '../../domain/outcome'
import {
  coverPlay,
  halvesOf,
  joinedNames,
  matchTiles,
  montageOfMatch,
  teamMontageLength,
  yourName,
  type RoundFact,
  type ScoreLine,
  type Team,
  type TeamMatch,
  type TeamMontage,
} from '../../domain/team'
import type { TeamPlay } from '../../domain/teammates'
import { Missing } from '../../parts/Missing'
import { PageMessage } from '../../parts/PageMessage'
import { useFailed } from '../../parts/useFailed'
import { BackLink } from '../../ui/BackLink'
import { Button } from '../../ui/Button'
import { CardGrid } from '../../ui/CardGrid'
import { cx } from '../../ui/cx'
import { Facts } from '../../ui/Facts'
import { PlayCard } from '../../ui/PlayCard'
import { ResultPill } from '../../ui/ResultPill'
import { RoundStrip } from '../../ui/RoundStrip'
import { Scoreboards } from '../../ui/Scoreboards'
import { Section } from '../../ui/Section'
import { Tiles } from '../../ui/Tiles'
import { usePhone } from '../../ui/useMediaQuery'
import { useViewer } from '../../viewer/context'
import { usePlayItem, useTeam } from './hooks'
import { montageCuts, montagePeople, teamMontageItem } from './montage'
import { Crest } from './parts/Crest'
import { NoTeam } from './parts/NoTeam'
import { TeamMontageActions } from './parts/TeamMontageActions'
import { TeamMontageCard } from './parts/TeamMontageCard'
import styles from './TeamMatchPage.module.css'

/** One team match, round by round: who played how, the plays, and its montage. */
export default function TeamMatchPage() {
  const { matchId = '' } = useParams()
  const { data: team, error, loading, retry } = useTeam()
  const match = team?.matches.find((m) => m.matchId === matchId)
  usePageTitle(match ? matchTitle(match) : undefined)

  if (team === undefined) return <Missing waiting={loading} error={error} retry={retry} />
  if (team === null) return <NoTeam />
  if (!match) {
    return <PageMessage title="Nothing here" line="Your team’s last 30 days of matches are on its page" next={{ to: pathTo('team'), label: 'Go to your team' }} />
  }
  return <MatchView team={team} match={match} />
}

/** Every play of the match, in round order, as the viewer opens them. */
function usePlays(team: Team, match: TeamMatch) {
  const toItem = usePlayItem()
  const facts = matchFacts(match)
  const plays = match.plays.flatMap((ref) => team.plays[ref.playId] ?? [])
  const items = plays.map((play) => toItem(play, facts, { kind: 'team' }, team.members.find((member) => member.name === play.by)?.avatar))
  return { plays, items }
}

function MatchView({ team, match }: { team: Team; match: TeamMatch }) {
  const phone = usePhone()
  const viewer = useViewer()
  const you = yourName(team)
  const { plays, items } = usePlays(team, match)
  const open = (playId: string) => {
    const index = plays.findIndex((play) => play.id === playId)
    if (index >= 0) viewer.open(items, index)
  }

  const head = <Head team={team} match={match} phone={phone} />
  const numbers = matchTiles(match)
  const tiles = numbers.length > 0 && <Tiles tiles={numbers} framed className={styles.tiles} />
  const rounds = <Rounds team={team} match={match} onOpen={open} />
  const boards = <Boards team={team} match={match} />
  const grid = <Plays plays={plays} you={you} coming={match.coming ?? false} onOpen={open} />
  const montage = <MontagePanel team={team} match={match} plays={plays} you={you} />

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
  const { us, them: theirs } = match.score
  const score = (
    <span className={styles.score}>
      <span className="visually-hidden">{`${us} to ${theirs}`}</span>
      <span aria-hidden="true">{us}</span>
      <span aria-hidden="true" className={styles.dash} />
      <span aria-hidden="true">{theirs}</span>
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
            {them?.tag && <Crest tag={them.tag} size={52} them />}
            <span className={styles.sideName}>{them?.name ?? 'Opponents'}</span>
          </span>
        </h1>
        <p className={styles.factsPhone}>
          <ResultPill outcome={outcomeOf(match.score)} />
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
              {them.tag && <Crest tag={them.tag} size={56} them />}
            </>
          )}
        </h1>
        <ResultPill large outcome={outcomeOf(match.score)} />
      </div>
      <Facts facts={facts} className={styles.facts} />
    </header>
  )
}

// ---------------------------------------------------------------------------- rounds

/** Whose first kill it was, where the demo says. */
function FirstKill({ round: { firstKill } }: { round: RoundFact }) {
  return firstKill === undefined ? null : <span className={cx(styles.dot, firstKill && styles.dotOurs)} />
}

function Rounds({ team, match, onOpen }: { team: Team; match: TeamMatch; onOpen: (playId: string) => void }) {
  const you = yourName(team)
  const plays = match.plays.flatMap((ref) => team.plays[ref.playId] ?? [])
  /** The one play a round opens: the player's own when there are more. */
  const playIn = (number: number) => {
    const made = plays.filter((play) => play.round === number)
    return made.find((play) => play.by === you) ?? made[0]
  }
  const knowsFirstKills = match.rounds.some((round) => round.firstKill !== undefined)
  return (
    <RoundStrip
      playLabel="A play"
      marks={
        knowsFirstKills
          ? [
              { label: 'Our first kill', mark: <span className={cx(styles.dot, styles.dotOurs)} /> },
              { label: 'Their first kill', mark: <span className={styles.dot} /> },
            ]
          : []
      }
      halves={halvesOf(match, games.get(match.gameId).roundsPerHalf).map((half) => ({
        ...half,
        side: half.side && `${half.side} side`,
        rounds: half.rounds.map((round, i) => {
          const number = half.start + i + 1
          const play = playIn(number)
          const { firstKill } = round
          return {
            number,
            won: round.won,
            said: known(
              `Round ${number}`,
              round.won ? 'won' : 'lost',
              firstKill === undefined ? undefined : firstKill ? 'our first kill' : 'their first kill',
            ).join(', '),
            mark: <FirstKill round={round} />,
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
  const you = yourName(team)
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

interface PlaysProps {
  plays: readonly TeamPlay[]
  you: string
  /** More of them are still being made. */
  coming: boolean
  onOpen: (playId: string) => void
}

function Plays({ plays, you, coming, onOpen }: PlaysProps) {
  const waiting = plays.length === 0 ? 'Plays from this match are on their way' : 'More plays are on their way'
  return (
    <Section title="Plays" count={plays.length || undefined} aside={coming && plays.length > 0 && <p className={styles.waiting}>{waiting}</p>}>
      {plays.length === 0 ? (
        <p className="soft">{coming ? waiting : 'No plays in this match'}</p>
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

interface MontagePanelProps {
  team: Team
  match: TeamMatch
  plays: readonly TeamPlay[]
  you: string
}

/** The match's montage, or the way to make one: once its plays are in, and more than one of the team has some. */
function MontagePanel({ team, match, plays, you }: MontagePanelProps) {
  const made = team.montages.find((montage) => montage.matchIds.length === 1 && montage.matchIds[0] === match.matchId)
  if (made) return <MadeMontage team={team} montage={made} you={you} />
  const picked = montageOfMatch(plays, joinedNames(team))
  if (match.coming || picked.length === 0) return null
  return <NewMontage team={team} match={match} plays={picked} you={you} />
}

/** "5 plays from 2 players" */
function MontageSize({ plays, players }: { plays: number; players: number }) {
  return (
    <p className="soft">
      {count(plays, 'play')} from {count(players, 'player')}
    </p>
  )
}

function NewMontage({ team, match, plays, you }: MontagePanelProps) {
  const adapter = useAdapter()
  const failed = useFailed()
  const [asking, setAsking] = useState(false)
  const players = [...new Set(plays.map((play) => play.by))]
  const length = teamMontageLength(plays)

  const make = () => {
    setAsking(true)
    adapter.team
      .makeMatchMontage(match.matchId)
      .catch(failed('The montage didn’t start. Try again.'))
      .finally(() => setAsking(false))
  }

  return (
    <section aria-labelledby="match-montage" className={styles.montagePanel}>
      <TeamMontageCard
        picture={coverPlay(plays, you)?.picture ?? match.picture}
        durationSec={length}
        people={montagePeople(team, { players })}
        you={you}
        label={`The montage of this match: ${count(plays.length, 'play')}, about ${duration(length)}`}
        className={styles.montageCard}
      />
      <div className={styles.montageText}>
        <h2 id="match-montage" className="t-title-sm">
          Montage
        </h2>
        <MontageSize plays={plays.length} players={players.length} />
        <Button variant="next" onClick={make} disabled={asking} className={styles.make}>
          Make the montage
        </Button>
      </div>
    </section>
  )
}

function MadeMontage({ team, montage, you }: { team: Team; montage: TeamMontage; you: string }) {
  const viewer = useViewer()
  const underway = montage.status.kind !== 'ready'
  const said = [montage.title, count(montage.playIds.length, 'play'), duration(montage.durationSec)].join(', ')

  return (
    <section aria-labelledby="match-montage" className={styles.montagePanel}>
      <TeamMontageCard
        picture={montage.picture}
        durationSec={montage.durationSec}
        people={montagePeople(team, montage)}
        you={you}
        ticks={montageCuts(team, montage)}
        label={underway ? `The montage of ${said}` : `Watch ${said}`}
        onOpen={() => viewer.open([teamMontageItem(team, montage)], 0)}
        underway={underway}
        className={styles.montageCard}
      />
      <div className={styles.montageText}>
        <h2 id="match-montage" className="t-title-sm">
          {underway ? 'Montage' : montage.title}
        </h2>
        <MontageSize plays={montage.playIds.length} players={montage.players.length} />
        <TeamMontageActions team={team} montage={montage} />
      </div>
    </section>
  )
}
