import { useState } from 'react'
import { Link } from 'react-router-dom'
import { pathTo } from '../../app/features'
import { usePageTitle } from '../../app/usePageTitle'
import { useSessionState } from '../../app/session'
import { useUpload } from '../../app/upload'
import { destinations } from '../../config/destinations'
import { useAdapter } from '../../data/hooks'
import { amount, count, duration, shortDate, type Fact } from '../../domain/format'
import { mapName, matchTitle, sourceName } from '../../domain/library'
import {
  bestPlayer,
  decimal,
  isWin,
  montageTicks,
  playersWithPlays,
  summarize,
  waitForJoin,
  type Team,
  type TeamMatch,
  type TeamMember,
  type TeamMontage,
  type TeamSummary,
} from '../../domain/team'
import { DownloadButton } from '../../parts/DownloadButton'
import { Missing } from '../../parts/Missing'
import { PostButton } from '../../parts/PostButton'
import { postedLine } from '../../parts/usePosted'
import { Button } from '../../ui/Button'
import { cx } from '../../ui/cx'
import { Facts } from '../../ui/Facts'
import { Icon } from '../../ui/Icon'
import { LowerThird } from '../../ui/LowerThird'
import { Avatar, Frame, Picture } from '../../ui/Picture'
import { Section } from '../../ui/Section'
import { useNarrow, usePhone } from '../../ui/useMediaQuery'
import { useViewer } from '../../viewer/context'
import { useCopiedLinks, useTeam, useTeamPosted } from './hooks'
import { NoTeam } from './parts/NoTeam'
import { madeLine, montageFacts, montagePeople, teamMontageItem } from './montage'
import { Bar } from './parts/Bar'
import { CopyLinkButton } from '../../ui/CopyLinkButton'
import { Faces } from './parts/Faces'
import { ResultPill } from '../../ui/ResultPill'
import { YouTag } from '../../ui/YouTag'
import { InvitedTag } from './parts/Tags'
import { TeamHead } from './parts/TeamHead'
import { TeamMontageCard } from './parts/TeamMontageCard'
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
  const order = team.members.map((member) => member.name)
  const summary = summarize(team.matches, order)

  return (
    <div className="page">
      <TeamHead team={team} record={summary} />
      <div className={styles.grid}>
        <div className={styles.main}>
          <Montages team={team} />
        </div>
        <div className={styles.aside}>
          <Players team={team} summary={summary} />
          <Recent team={team} summary={summary} />
        </div>
      </div>
      <Matches team={team} />
    </div>
  )
}

// ---------------------------------------------------------------------------- montages

function Montages({ team }: { team: Team }) {
  const viewer = useViewer()
  const phone = usePhone()
  const [first, ...rest] = team.montages
  const you = team.members.find((member) => member.you)?.name
  const open = (montage: TeamMontage) => viewer.open([teamMontageItem(team, montage)], 0)
  const label = (montage: TeamMontage) =>
    `Watch ${montage.title}, ${count(montage.playIds.length, 'play')}, ${duration(montage.durationSec)}`

  return (
    <Section title="Montages">
      {!first ? (
        <p className="soft">No montages yet. Make one from a match below.</p>
      ) : (
        <div className={styles.montages}>
          <div className={styles.lead}>
            <TeamMontageCard
              picture={first.picture}
              durationSec={first.durationSec}
              people={phone ? montagePeople(team, first) : undefined}
              you={you}
              ticks={montageTicks(first.playIds.length)}
              label={label(first)}
              onOpen={() => open(first)}
              cutting={first.status === 'cutting'}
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
            <LeadActions team={team} montage={first} />
          </div>
          {rest.length > 0 && (
            <ul className={styles.others}>
              {rest.map((montage) => (
                <li key={montage.id} className={styles.small}>
                  <TeamMontageCard
                    picture={montage.picture}
                    durationSec={montage.durationSec}
                    people={montagePeople(team, montage)}
                    you={you}
                    ticks={montageTicks(montage.playIds.length)}
                    label={label(montage)}
                    onOpen={() => open(montage)}
                    cutting={montage.status === 'cutting'}
                    size="sm"
                  />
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

/** A montage's name and facts under its picture. */
function MontageWords({ montage, lead = false }: { montage: TeamMontage; lead?: boolean }) {
  return (
    <span className={styles.words}>
      <span className={lead ? 't-title-sm' : styles.wordsTitle}>{montage.title}</span>
      <Facts facts={montageFacts(montage)} layout="ends" className={styles.wordsFacts} />
    </span>
  )
}

function LeadActions({ team, montage }: { team: Team; montage: TeamMontage }) {
  const adapter = useAdapter()
  const phone = usePhone()
  const { markCopied, isCopied } = useCopiedLinks()
  const [posted, toggle] = useTeamPosted(montage.id, montage.posted, (id, next) => adapter.team.setTeamMontagePosted(id, next))

  if (montage.status === 'cutting') {
    return <p className={styles.note}>{madeLine(montage)}</p>
  }

  const invited = team.members.filter((member) => member.status === 'invited' && montage.players.includes(member.name))
  const only = invited.length === 1 ? invited[0] : undefined
  const code = only?.inviteCode
  return (
    <div className={styles.leadActions}>
      <div className={styles.buttons}>
        <DownloadButton target={{ kind: 'montage', id: montage.id }} />
        {invited.length > 0 ? (
          <Button disabled>{destinations.get('community').post}</Button>
        ) : (
          <PostButton posted={posted} onToggle={toggle} />
        )}
        {!phone && <span className={styles.made}>{madeLine(montage)}</span>}
      </div>
      {invited.length > 0 ? (
        <div className={styles.waiting}>
          <p className={styles.note}>{waitForJoin(invited.map((member) => member.name))}</p>
          {only && code && (
            <CopyLinkButton
              copied={isCopied(code)}
              url={pathTo('team-join', { code }) ?? '/'} onCopied={() => markCopied(code)}
              what={`${only.name}’s link`}
              size="md"
            />
          )}
        </div>
      ) : (
        <p className={styles.note}>{postedLine(posted)}</p>
      )}
    </div>
  )
}

// ---------------------------------------------------------------------------- players and the last 30 days

function Players({ team, summary }: { team: Team; summary: TeamSummary }) {
  const { session } = useSessionState()
  const { markCopied, isCopied } = useCopiedLinks()

  return (
    <section aria-labelledby="team-players" className={styles.panel}>
      <h2 id="team-players" className="t-title-sm">
        Players
      </h2>
      <ul className={styles.members}>
        {team.members.map((member) => {
          const line = summary.players.find((player) => player.name === member.name)
          const facts: Fact[] = line ? [[decimal(line.rating), 'rating'], amount(line.plays, 'play')] : ['No matches yet']
          const body = <MemberBody member={member} facts={facts} />
          const code = member.inviteCode
          if (member.status === 'invited') {
            return (
              <li key={member.name} className={styles.member}>
                {body}
                {code && (
                  <CopyLinkButton
                    copied={isCopied(code)}
                    url={pathTo('team-join', { code }) ?? '/'} onCopied={() => markCopied(code)}
                    what={`${member.name}’s link`}
                  />
                )}
              </li>
            )
          }
          const handle = member.you && session ? session.player.id : member.name.toLowerCase()
          return (
            <li key={member.name}>
              <Link to={pathTo('profile', { handle }) ?? '/'} className={cx(styles.member, styles.memberLink)}>
                {body}
                <Icon name="next" size="sm" className={styles.chevron} />
              </Link>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

function MemberBody({ member, facts }: { member: TeamMember; facts: readonly Fact[] }) {
  return (
    <>
      <Avatar name={member.name} picture={member.avatar} size={48} className={cx(member.you && styles.ring)} />
      <span className={styles.memberText}>
        <span className={styles.memberName}>
          {member.name}
          {member.you && <YouTag />}
          {member.status === 'invited' && <InvitedTag />}
        </span>
        <Facts facts={facts} className={styles.memberSub} />
      </span>
    </>
  )
}

function Recent({ team, summary }: { team: Team; summary: TeamSummary }) {
  const oldestFirst = [...team.matches].reverse()
  const first = oldestFirst[0]
  const last = oldestFirst[oldestFirst.length - 1]

  return (
    <section aria-labelledby="team-recent" className={styles.panel}>
      <div className={styles.panelHead}>
        <h2 id="team-recent" className="t-title-sm">
          Last 30 days
        </h2>
        <Link to={pathTo('team-stats') ?? '/'} className={styles.allStats}>
          All stats
          <Icon name="next" size="sm" />
        </Link>
      </div>
      {summary.matches === 0 ? (
        <p className="soft">No matches with three or more of you yet</p>
      ) : (
        <>
          <div className={styles.results}>
            <div className={styles.resultsHead}>
              <span className={styles.label}>Results</span>
              <span className={cx(styles.record, 'num')}>
                {summary.won}–{summary.lost}
              </span>
            </div>
            <span aria-hidden="true" className={styles.squares}>
              {oldestFirst.map((match) => (
                <span key={match.matchId} className={cx(styles.square, match.score.us > match.score.them && styles.squareWon)} />
              ))}
            </span>
            {first && last && (
              <div className={cx(styles.dates, 'num')}>
                <span>{shortDate(first.playedOn)}</span>
                <span>{shortDate(last.playedOn)}</span>
              </div>
            )}
          </div>
          <div className={styles.maps}>
            <span className={styles.label}>Maps</span>
            <ul className={styles.mapRows}>
              {summary.maps.map((map) => (
                <li key={map.mapId} className={styles.mapRow}>
                  <span className={styles.mapName}>{mapName(map.gameId, map.mapId)}</span>
                  <Bar pct={map.pct} />
                  <span className={cx(styles.mapRecord, 'num')}>
                    {map.won}–{map.lost}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </>
      )}
    </section>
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
  const plays = count(match.plays.length, 'play')
  const title = matchTitle(match)
  const date = shortDate(match.playedOn)
  const won = match.score.us > match.score.them
  // A phone names the other team, or where the match was played.
  const where = phone && match.opponent ? `vs ${match.opponent.name}` : against(match)
  const label = [`${title}, ${against(match)}, ${date}`, best ? `Best player: ${bestName}, ${decimal(best.rating)}` : '', plays, won ? 'Win' : 'Loss']
    .filter(Boolean)
    .join('. ')

  return (
    <Link to={pathTo('team-match', { matchId: match.matchId }) ?? '/'} className={styles.matchRow} aria-label={label}>
      <span className={styles.colMatch}>
        <Frame ratio="16 / 9" radius={8} className={styles.thumb}>
          <Picture picture={match.picture} alt="" />
        </Frame>
        <span className={styles.matchText}>
          <span className={cx(styles.matchTitle, 'num')}>{title}</span>
          <Facts facts={dated ? [where] : phone ? [`${where}, ${date}`, plays] : [`${where}, ${date}`]} layout="ends" className={styles.matchMeta} />
        </span>
      </span>
      {dated && <span className={cx(styles.date, 'num')}>{date}</span>}
      {!phone && (
        <>
          <span className={styles.best}>
            {best && bestMember && (
              <>
                <Avatar name={bestMember.name} picture={bestMember.avatar} size={32} className={cx(bestMember.you && styles.ring)} />
                <span className={styles.bestName}>{bestName}</span>
                <span className={cx(styles.bestRating, 'num')}>{decimal(best.rating)}</span>
              </>
            )}
          </span>
          <span className={styles.plays}>
            <Faces people={withPlays} you={team.members.find((m) => m.you)?.name} size={26} />
            <span className="num">{plays}</span>
          </span>
        </>
      )}
      <span className={styles.colResult}>
        <ResultPill win={isWin(match.score)} />
      </span>
    </Link>
  )
}
