import { Link } from 'react-router-dom'
import { pathTo } from '../../app/features'
import { useUpload } from '../../app/upload'
import { usePageTitle } from '../../app/usePageTitle'
import { count, duration, known, shortDate } from '../../domain/format'
import { mapName, matchTitle, sourceName } from '../../domain/library'
import { OUTCOMES, outcomeOf, recordText, shortRecord } from '../../domain/outcome'
import {
  bestPlayer,
  decimal,
  joinedNames,
  montageToMake,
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
import { ShowAll } from '../../ui/ShowAll'
import { useMediaQuery, useNarrow, usePhone } from '../../ui/useMediaQuery'
import { useViewer } from '../../viewer/context'
import { useTeam } from './hooks'
import { madeLine, montageCuts, montageFacts, montagePeople, teamMontageItem } from './montage'
import { Bar } from './parts/Bar'
import { Faces } from './parts/Faces'
import { FirstMatch } from './parts/FirstMatch'
import { NewMontage } from './parts/MontagePanel'
import { NoTeam } from './parts/NoTeam'
import { PlayersPanel } from './parts/PlayersPanel'
import { TeamHead } from './parts/TeamHead'
import { TeamMontageActions } from './parts/TeamMontageActions'
import { TeamMontageCard } from './parts/TeamMontageCard'
import { TeamPanel } from './parts/TeamPanel'
import styles from './TeamPage.module.css'

/** How many show before "Show all": the newest montage and a row under it, so the matches are never far down. */
const MONTAGES_SHOWN = 3
const MATCHES_SHOWN = 8

/** From here down the page is one column (TeamPage.module.css). */
const ONE_COLUMN = '(max-width: 900px)'
/** From here down the column beside the players has no room for a table. */
const TIGHT_COLUMN = '(max-width: 1240px)'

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
  // Until it has a montage, the column beside the players has room for the matches.
  const oneColumn = useMediaQuery(ONE_COLUMN)
  const beside = started && team.montages.length === 0 && !oneColumn

  return (
    <div className="page">
      <TeamHead team={team} summary={summary} />
      <div className={styles.grid}>
        <div className={styles.main}>
          {started ? <Montages team={team} /> : <FirstMatch line="Matches with three or more of you show up here" />}
          {beside && <Matches team={team} beside />}
        </div>
        <div className={styles.aside}>
          <PlayersPanel team={team} summary={summary} />
          {started && <Recent team={team} summary={summary} />}
        </div>
      </div>
      {started && !beside && <Matches team={team} />}
    </div>
  )
}

// ---------------------------------------------------------------------------- montages

function Montages({ team }: { team: Team }) {
  const [newest] = team.montages
  const next = newest ? undefined : montageToMake(team)

  return (
    <Section title="Montages">
      {next ? (
        <NewMontage team={team} match={next.match} plays={next.plays} title={matchTitle(next.match)} sub />
      ) : newest ? (
        <div className={styles.montages}>
          <ShowAll items={team.montages} first={MONTAGES_SHOWN} what="montages">
            {(shown) => (
              <>
                <NewestMontage team={team} montage={newest} />
                <OlderMontages team={team} montages={shown.slice(1)} />
              </>
            )}
          </ShowAll>
        </div>
      ) : (
        <p className="soft">{noMontages(team)}</p>
      )}
    </Section>
  )
}

/** What every card of a montage has. */
function useMontageCard(team: Team) {
  const viewer = useViewer()
  return (montage: TeamMontage) => {
    const underway = montage.status.kind !== 'ready'
    const said = [montage.title, count(montage.playIds.length, 'play'), duration(montage.durationSec)].join(', ')
    return {
      picture: montage.picture,
      durationSec: montage.durationSec,
      you: yourName(team),
      ticks: montageCuts(team, montage),
      label: underway ? said : `Watch ${said}`,
      onOpen: () => viewer.open([teamMontageItem(team, montage)], 0),
      underway,
    }
  }
}

/** The big one, with what can be done with it. */
function NewestMontage({ team, montage }: { team: Team; montage: TeamMontage }) {
  const phone = usePhone()
  const cardOf = useMontageCard(team)
  const band = (
    <LowerThird
      name={team.name}
      title={montage.title}
      facts={[count(montage.playIds.length, 'play'), count(montage.players.length, 'player')]}
      animate={false}
    />
  )

  return (
    <div className={styles.lead}>
      <TeamMontageCard {...cardOf(montage)} people={phone ? montagePeople(team, montage) : undefined} eager band={phone ? undefined : band} />
      {phone && <MontageWords montage={montage} lead />}
      <TeamMontageActions team={team} montage={montage} aside={!phone && <span className={styles.made}>{madeLine(montage)}</span>} />
    </div>
  )
}

function OlderMontages({ team, montages }: { team: Team; montages: readonly TeamMontage[] }) {
  const cardOf = useMontageCard(team)
  if (montages.length === 0) return null

  return (
    <ul className={styles.others}>
      {montages.map((montage) => (
        <li key={montage.id} className={styles.small}>
          <TeamMontageCard {...cardOf(montage)} people={montagePeople(team, montage)} size="sm" />
          <MontageWords montage={montage} />
        </li>
      ))}
    </ul>
  )
}

/** Why there is none, and none to make yet. */
function noMontages(team: Team): string {
  if (joinedNames(team).length < 2) return 'Montages start once your teammates join'
  if (team.matches.some((match) => match.coming)) return 'Montages start once the plays are in'
  return 'Montages take plays from two or more of you'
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
              <span className={styles.record}>{recordText(summary.record)}</span>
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
                  <span className={styles.mapRecord}>{shortRecord(map)}</span>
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

/** Every match three or more of them played in: across the page, or in the column beside the players. */
function Matches({ team, beside = false }: { team: Team; beside?: boolean }) {
  const upload = useUpload()
  const phone = usePhone()
  const narrow = useNarrow()
  const tight = useMediaQuery(TIGHT_COLUMN)
  const layout: RowLayout = phone || (beside && tight) ? 'lines' : beside || narrow ? 'columns' : 'dated'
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
          <ShowAll items={team.matches} first={MATCHES_SHOWN} what="matches" className={styles.showAll}>
            {(shown) => (
              <div className={cx(styles.table, beside && styles.beside, layout === 'lines' && styles.lines)}>
                {layout !== 'lines' && (
                  <div aria-hidden="true" className={cx(styles.matchRow, styles.matchHead)}>
                    <span className={styles.colMatch}>Match</span>
                    {layout === 'dated' && <span>Date</span>}
                    <span>Best player</span>
                    <span>Plays</span>
                    <span className={styles.colResult}>Result</span>
                  </div>
                )}
                <ul className={styles.matchList}>
                  {shown.map((match) => (
                    <li key={match.matchId}>
                      <MatchRow team={team} match={match} order={order} layout={layout} />
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </ShowAll>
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

/**
 * What a match's row has room for: every fact in a column of its own; the date with where it was played; or two lines
 * and the result.
 */
type RowLayout = 'dated' | 'columns' | 'lines'

interface MatchRowProps {
  team: Team
  match: TeamMatch
  order: readonly string[]
  layout: RowLayout
}

function MatchRow({ team, match, order, layout }: MatchRowProps) {
  const phone = usePhone()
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
          <Facts facts={known(layout === 'dated' ? where : `${where}, ${date}`, layout === 'lines' && plays)} layout="ends" className={styles.matchMeta} />
        </span>
      </span>
      {layout === 'dated' && <span className={styles.date}>{date}</span>}
      {layout !== 'lines' && (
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
            {withPlays.length > 0 && <Faces people={withPlays} you={yourName(team)} size={26} />}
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
