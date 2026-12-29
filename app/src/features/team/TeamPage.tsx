import { useState } from 'react'
import { Link } from 'react-router-dom'
import { pathTo } from '../../app/features'
import { useUpload } from '../../app/upload'
import { usePageTitle } from '../../app/usePageTitle'
import { count, duration, known, shortDate } from '../../domain/format'
import { mapName, matchTitle, sourceName } from '../../domain/library'
import { OUTCOMES, outcomeOf } from '../../domain/outcome'
import {
  bestPlayer,
  decimal,
  joinedNames,
  montageOfMatch,
  playersWithPlays,
  summarize,
  yourName,
  type Team,
  type TeamMatch,
  type TeamMontage,
  type TeamSummary,
} from '../../domain/team'
import { Missing } from '../../parts/Missing'
import { Button } from '../../ui/Button'
import { cx } from '../../ui/cx'
import { Facts } from '../../ui/Facts'
import { Icon } from '../../ui/Icon'
import { LowerThird } from '../../ui/LowerThird'
import { Avatar, Frame, Picture } from '../../ui/Picture'
import { ResultPill } from '../../ui/ResultPill'
import { Section } from '../../ui/Section'
import { useNarrow, usePhone } from '../../ui/useMediaQuery'
import { useViewer } from '../../viewer/context'
import { useTeam } from './hooks'
import { madeLine, montageCuts, montageFacts, montagePeople, teamMontageItem } from './montage'
import { Bar } from './parts/Bar'
import { Faces } from './parts/Faces'
import { FirstMatch } from './parts/FirstMatch'
import { NoTeam } from './parts/NoTeam'
import { PlayersPanel } from './parts/PlayersPanel'
import { TeamHead } from './parts/TeamHead'
import { TeamMontageActions } from './parts/TeamMontageActions'
import { TeamMontageCard } from './parts/TeamMontageCard'
import { TeamPanel } from './parts/TeamPanel'
import styles from './TeamPage.module.css'

/** How many matches the list shows before "Show all". */
const MATCHES_SHOWN = 8

/** The team: its montages, its players, its last 30 days and its matches. */
export default function TeamPage() {
  const { data: team, error, loading, retry } = useTeam()

  usePageTitle(team?.name)
  if (team === undefined) return <Missing waiting={loading} error={error} retry={retry} />
  if (team === null) return <NoTeam />
  return <Overview team={team} />
}

function Overview({ team }: { team: Team }) {
  const summary = summarize(
    team.matches,
    team.members.map((member) => member.name),
  )
  // Before its first match there is one thing to say and one to do, instead of an empty block for everything to come.
  const started = team.matches.length > 0 || team.montages.length > 0

  return (
    <div className="page">
      <TeamHead team={team} summary={summary} />
      <div className={styles.grid}>
        <div className={styles.main}>{started ? <Montages team={team} /> : <FirstMatch line="Matches with three or more of you show up here" />}</div>
        <div className={styles.aside}>
          <PlayersPanel team={team} summary={summary} />
          {started && <Recent team={team} summary={summary} />}
        </div>
      </div>
      {started && <Matches team={team} />}
    </div>
  )
}

// ---------------------------------------------------------------------------- montages

function Montages({ team }: { team: Team }) {
  const viewer = useViewer()
  const phone = usePhone()
  const [first, ...rest] = team.montages
  const you = yourName(team)

  /** What every card of a montage has. */
  const cardOf = (montage: TeamMontage) => {
    const underway = montage.status.kind !== 'ready'
    const said = [montage.title, count(montage.playIds.length, 'play'), duration(montage.durationSec)].join(', ')
    return {
      picture: montage.picture,
      durationSec: montage.durationSec,
      you,
      ticks: montageCuts(team, montage),
      label: underway ? said : `Watch ${said}`,
      onOpen: () => viewer.open([teamMontageItem(team, montage)], 0),
      underway,
    }
  }

  return (
    <Section title="Montages">
      {!first ? (
        <p className="soft">{noMontages(team)}</p>
      ) : (
        <div className={styles.montages}>
          <div className={styles.lead}>
            <TeamMontageCard
              {...cardOf(first)}
              people={phone ? montagePeople(team, first) : undefined}
              eager
              band={
                phone ? undefined : (
                  <LowerThird
                    name={team.name}
                    title={first.title}
                    facts={[count(first.playIds.length, 'play'), count(first.players.length, 'player')]}
                    animate={false}
                  />
                )
              }
            />
            {phone && <MontageWords montage={first} lead />}
            <TeamMontageActions team={team} montage={first} aside={!phone && <span className={styles.made}>{madeLine(first)}</span>} />
          </div>
          {rest.length > 0 && (
            <ul className={styles.others}>
              {rest.map((montage) => (
                <li key={montage.id} className={styles.small}>
                  <TeamMontageCard {...cardOf(montage)} people={montagePeople(team, montage)} size="sm" />
                  <MontageWords montage={montage} />
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </Section>
  )
}

/** Where the first one comes from: a match two of those who are in have plays of. */
function noMontages(team: Team): string {
  const joined = joinedNames(team)
  if (joined.length < 2) return 'Montages start once your teammates join'
  const canMake = team.matches.some((match) => montageOfMatch(match.plays.flatMap((ref) => team.plays[ref.playId] ?? []), joined).length > 0)
  return canMake ? 'No montages yet. Make one from a match below.' : 'No montages yet. They take plays from two or more of you.'
}

/** A montage's name and facts under its picture. The big one says how far it is over its buttons. */
function MontageWords({ montage, lead = false }: { montage: TeamMontage; lead?: boolean }) {
  const [plays, standing] = montageFacts(montage)
  const elsewhere = lead && montage.status.kind !== 'ready'
  return (
    <span className={styles.words}>
      <span className={lead ? 't-title-sm' : styles.wordsTitle}>{montage.title}</span>
      <Facts facts={known(plays, !elsewhere && standing)} layout="ends" className={styles.wordsFacts} />
    </span>
  )
}

// ---------------------------------------------------------------------------- the last 30 days

function Recent({ team, summary }: { team: Team; summary: TeamSummary }) {
  const oldestFirst = [...team.matches].reverse()
  const days = [...new Set([oldestFirst[0], oldestFirst.at(-1)].flatMap((match) => (match ? shortDate(match.playedOn) : [])))]

  return (
    <TeamPanel
      title="Last 30 days"
      aside={
        summary.matches > 0 && (
          <Link to={pathTo('team-stats') ?? '/'} className={styles.allStats}>
            All stats
            <Icon name="next" size="sm" />
          </Link>
        )
      }
    >
      {summary.matches === 0 ? (
        <p className="soft">No matches with three or more of you</p>
      ) : (
        <>
          <div className={styles.results}>
            <div className={styles.resultsHead}>
              <span className={styles.label}>Results</span>
              <span className={styles.record}>
                {summary.won}–{summary.lost}
              </span>
            </div>
            <span aria-hidden="true" className={styles.squares}>
              {oldestFirst.map((match) => (
                <span key={match.matchId} className={cx(styles.square, styles[outcomeOf(match.score)])} />
              ))}
            </span>
            <div className={styles.dates}>
              {days.map((day) => (
                <span key={day}>{day}</span>
              ))}
            </div>
          </div>
          <div className={styles.maps}>
            <span className={styles.label}>Maps</span>
            <ul className={styles.mapRows}>
              {summary.maps.map((map) => (
                <li key={map.mapId} className={styles.mapRow}>
                  <span className={styles.mapName}>{mapName(map.gameId, map.mapId)}</span>
                  <Bar pct={map.pct} />
                  <span className={styles.mapRecord}>
                    {map.won}–{map.lost}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </>
      )}
    </TeamPanel>
  )
}

// ---------------------------------------------------------------------------- matches

function Matches({ team }: { team: Team }) {
  const upload = useUpload()
  const phone = usePhone()
  // Without room for a column of its own, the date goes with where the match was played.
  const dated = !useNarrow()
  const [all, setAll] = useState(false)
  const shown = all ? team.matches : team.matches.slice(0, MATCHES_SHOWN)
  const order = team.members.map((member) => member.name)

  return (
    <Section
      title="Matches"
      className={styles.matches}
      aside={
        <Button variant="text" icon="upload" onClick={upload.pick}>
          Upload a scrim
        </Button>
      }
    >
      <div className={styles.matchesBody}>
        <p className={cx(styles.matchesSub, 'soft')}>Matches with three or more of you</p>
        {team.matches.length === 0 ? (
          <p className="soft">They show up here when three or more of you play together</p>
        ) : (
          <>
            <div className={styles.table}>
              {!phone && (
                <div aria-hidden="true" className={cx(styles.matchRow, styles.matchHead)}>
                  <span className={styles.colMatch}>Match</span>
                  {dated && <span>Date</span>}
                  <span>Best player</span>
                  <span>Plays</span>
                  <span className={styles.colResult}>Result</span>
                </div>
              )}
              <ul className={styles.matchList}>
                {shown.map((match) => (
                  <li key={match.matchId}>
                    <MatchRow team={team} match={match} order={order} phone={phone} dated={dated} />
                  </li>
                ))}
              </ul>
            </div>
            {team.matches.length > MATCHES_SHOWN && (
              <div className={styles.showAll}>
                <Button onClick={() => setAll((was) => !was)} aria-expanded={all}>
                  {all ? 'Show fewer' : `Show all ${team.matches.length}`}
                </Button>
              </div>
            )}
          </>
        )}
      </div>
    </Section>
  )
}

/** "Scrim vs Copper Line", or "FACEIT" when nobody knows the other team. */
function against(match: TeamMatch): string {
  const source = sourceName(match.gameId, match.sourceId)
  return match.opponent ? `${source} vs ${match.opponent.name}` : source
}

interface MatchRowProps {
  team: Team
  match: TeamMatch
  order: readonly string[]
  phone: boolean
  /** The date has a column of its own. */
  dated: boolean
}

function MatchRow({ team, match, order, phone, dated }: MatchRowProps) {
  const best = bestPlayer(match, order)
  const bestMember = best ? team.members.find((member) => member.name === best.name) : undefined
  const bestName = bestMember?.you ? 'You' : (best?.name ?? '')
  const withPlays = playersWithPlays(match.plays, order).flatMap((name) => {
    const member = team.members.find((m) => m.name === name)
    return member ? [member] : []
  })
  const plays = match.plays.length > 0 ? count(match.plays.length, 'play') : match.coming ? 'Plays on their way' : 'No plays'
  const title = matchTitle(match)
  const date = shortDate(match.playedOn)
  const outcome = outcomeOf(match.score)
  // A phone names the other team, or where the match was played.
  const where = phone && match.opponent ? `vs ${match.opponent.name}` : against(match)
  const label = [`${title}, ${against(match)}, ${date}`, best ? `Best player: ${bestName}, ${decimal(best.rating)}` : '', plays, OUTCOMES[outcome]]
    .filter(Boolean)
    .join('. ')

  return (
    <Link to={pathTo('team-match', { matchId: match.matchId }) ?? '/'} className={styles.matchRow} aria-label={label}>
      <span className={styles.colMatch}>
        <Frame ratio="16 / 9" radius={8} className={styles.thumb}>
          <Picture picture={match.picture} alt="" />
        </Frame>
        <span className={styles.matchText}>
          <span className={styles.matchTitle}>{title}</span>
          <Facts facts={dated ? [where] : phone ? [`${where}, ${date}`, plays] : [`${where}, ${date}`]} layout="ends" className={styles.matchMeta} />
        </span>
      </span>
      {dated && <span className={styles.date}>{date}</span>}
      {!phone && (
        <>
          <span className={styles.best}>
            {best && bestMember && (
              <>
                <Avatar name={bestMember.name} picture={bestMember.avatar} size={32} className={cx(bestMember.you && styles.ring)} />
                <span className={styles.bestName}>{bestName}</span>
                <span className={styles.bestRating}>{decimal(best.rating)}</span>
              </>
            )}
          </span>
          <span className={styles.plays}>
            <Faces people={withPlays} you={yourName(team)} size={26} />
            <span>{plays}</span>
          </span>
        </>
      )}
      <span className={styles.colResult}>
        <ResultPill outcome={outcome} />
      </span>
    </Link>
  )
}
