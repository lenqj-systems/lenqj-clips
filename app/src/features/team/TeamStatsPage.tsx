import { useSearchParams } from 'react-router-dom'
import { usePageTitle } from '../../app/usePageTitle'
import { shortDate } from '../../domain/format'
import { mapName, sourceName } from '../../domain/library'
import { recordText, shortRecord } from '../../domain/outcome'
import { decimal, summarize, type Team, type TeamMatch } from '../../domain/team'
import { Missing } from '../../parts/Missing'
import { Chips, type ChipOption } from '../../ui/Chips'
import { cx } from '../../ui/cx'
import { Facts } from '../../ui/Facts'
import { Avatar } from '../../ui/Picture'
import { Tiles } from '../../ui/Tiles'
import { usePhone } from '../../ui/useMediaQuery'
import { YouTag } from '../../ui/YouTag'
import { useTeam } from './hooks'
import { Bar } from './parts/Bar'
import { FirstMatch } from './parts/FirstMatch'
import { NoTeam } from './parts/NoTeam'
import { TeamHead } from './parts/TeamHead'
import styles from './TeamStatsPage.module.css'

/** Scrims first: they are the team's own matches. Other sources follow in the order they come. */
const SOURCE_ORDER = ['scrim', 'faceit', 'premier']
/** A chip names many matches: "Scrims". */
const PLURAL: Readonly<Record<string, string>> = { scrim: 'Scrims' }

function sourceOptions(matches: readonly TeamMatch[]): ChipOption<string>[] {
  const counts = new Map<string, { gameId: string; n: number }>()
  for (const match of matches) {
    const entry = counts.get(match.sourceId) ?? { gameId: match.gameId, n: 0 }
    entry.n += 1
    counts.set(match.sourceId, entry)
  }
  const rank = (id: string) => (SOURCE_ORDER.includes(id) ? SOURCE_ORDER.indexOf(id) : SOURCE_ORDER.length)
  return [...counts.entries()]
    .sort(([a], [b]) => rank(a) - rank(b))
    .map(([id, entry]) => ({ value: id, label: PLURAL[id] ?? sourceName(entry.gameId, id), count: entry.n }))
}

/** The team's numbers over the last 30 days, for every match or one kind of match. */
export default function TeamStatsPage() {
  const { data: team, error, loading, retry } = useTeam()
  usePageTitle(team ? `${team.name} stats` : undefined)
  if (team === undefined) return <Missing waiting={loading} error={error} retry={retry} />
  if (team === null) return <NoTeam />
  return <Stats team={team} />
}

function Stats({ team }: { team: Team }) {
  const phone = usePhone()
  const [params, setParams] = useSearchParams()
  const order = team.members.map((member) => member.name)
  const sources = sourceOptions(team.matches)
  const wanted = params.get('source') ?? 'all'
  const value = sources.some((source) => source.value === wanted) ? wanted : 'all'
  const matches = value === 'all' ? team.matches : team.matches.filter((match) => match.sourceId === value)
  const summary = summarize(matches, order)
  const newest = matches[0]
  const oldest = matches[matches.length - 1]
  const days = [...new Set([oldest, newest].flatMap((match) => (match ? [shortDate(match.playedOn)] : [])))]

  const choose = (next: string) => setParams(next === 'all' ? {} : { source: next }, { replace: true })

  return (
    <div className="page">
      <TeamHead team={team} summary={summarize(team.matches, order)} />
      {team.matches.length === 0 ? (
        <FirstMatch line="Stats come with the matches three or more of you play together" />
      ) : (
        <>
          <div className={styles.filters}>
            {sources.length > 1 && (
              <Chips
                label="Matches"
                options={[{ value: 'all', label: 'All', count: team.matches.length }, ...sources]}
                value={value}
                onChange={choose}
                scroll={phone}
              />
            )}
            <p className={styles.span}>{days.join(' to ')}</p>
          </div>

          <Tiles tiles={summary.tiles} framed className={styles.tiles} />

          <div className={cx(styles.panels, summary.groups.length === 0 && styles.mapsOnly)}>
            <section aria-labelledby="team-maps" className={styles.panel}>
              <h2 id="team-maps" className="t-title-sm">
                Maps
              </h2>
              {!phone && (
                <div aria-hidden="true" className={cx(styles.mapRow, styles.mapHead)}>
                  <span />
                  <span>Matches won</span>
                  <span />
                  <span className={styles.right}>CT</span>
                  <span className={styles.right}>T</span>
                </div>
              )}
              <ul className={cx(styles.rows, styles.maps)}>
                {summary.maps.map((map) => (
                  <li key={map.mapId} className={styles.mapRow}>
                    <span className={styles.mapText}>
                      <span className={styles.rowLabel}>{mapName(map.gameId, map.mapId)}</span>
                      {phone ? (
                        <Facts facts={[[map.ct, 'CT'], [map.t, 'T']]} className={styles.rowSides} />
                      ) : (
                        <span className={styles.rowSub}>
                          <span className="visually-hidden">Won and lost: </span>
                          {recordText(map)}
                        </span>
                      )}
                    </span>
                    <Bar pct={map.pct} />
                    <span className={styles.strong}>
                      <span className="visually-hidden">Matches won: </span>
                      {map.pct}%
                    </span>
                    {phone ? (
                      <span className={cx(styles.right, styles.soft)}>
                        <span className="visually-hidden">Won and lost: </span>
                        {shortRecord(map)}
                      </span>
                    ) : (
                      <>
                        <span className={cx(styles.right, styles.soft)}>
                          <span className="visually-hidden">Rounds won on CT: </span>
                          {map.ct}
                        </span>
                        <span className={cx(styles.right, styles.soft)}>
                          <span className="visually-hidden">Rounds won on T: </span>
                          {map.t}
                        </span>
                      </>
                    )}
                  </li>
                ))}
              </ul>
              <p className={styles.foot}>CT and T: rounds won on each side</p>
            </section>

            {summary.groups.length > 0 && (
              <section aria-labelledby="team-rounds" className={styles.panel}>
                <h2 id="team-rounds" className="t-title-sm">
                  Rounds won
                </h2>
                {summary.groups.map((group) => (
                  <div key={group.label} className={styles.group}>
                    <h3 className={styles.groupLabel}>{group.label}</h3>
                    <ul className={styles.rows}>
                      {group.rows.map((row) => (
                        <li key={row.label} className={styles.rateRow}>
                          <span className={styles.rowLabel}>{row.label}</span>
                          <Bar pct={row.pct} />
                          <span className={cx(styles.rate, styles.strong)}>{row.pct}%</span>
                          <span className={cx(styles.rate, styles.soft)}>
                            {row.won} of {row.of}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </section>
            )}
          </div>

          <section aria-labelledby="team-players-table" className={cx(styles.panel, styles.players)}>
            <h2 id="team-players-table" className="t-title-sm">
              Players
            </h2>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col">Player</th>
                  <th scope="col">Rating</th>
                  <th scope="col">K–D</th>
                  <th scope="col">ADR</th>
                  {!phone && (
                    <>
                      <th scope="col">KAST</th>
                      <th scope="col">Opening duels</th>
                      <th scope="col">Clutches</th>
                      <th scope="col">Flash assists</th>
                    </>
                  )}
                </tr>
              </thead>
              <tbody>
                {summary.players.map((player) => {
                  const member = team.members.find((m) => m.name === player.name)
                  const you = member?.you ?? false
                  return (
                    <tr key={player.name} className={cx(you && styles.you)}>
                      <th scope="row">
                        <span className={styles.who}>
                          <Avatar name={player.name} picture={member?.avatar} size={32} />
                          <span className={cx(styles.whoName, you && styles.strong)}>{player.name}</span>
                          {you && !phone && <YouTag />}
                        </span>
                      </th>
                      <td className={styles.strong}>{decimal(player.rating)}</td>
                      <td>{decimal(player.kd)}</td>
                      <td>{player.adr}</td>
                      {!phone && (
                        <>
                          <td>{player.kast}%</td>
                          <td>
                            {player.openingWon}–{player.openingLost}
                          </td>
                          <td>
                            {player.clutchesWon} of {player.clutches}
                          </td>
                          <td>{player.flashAssists}</td>
                        </>
                      )}
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </section>
        </>
      )}
    </div>
  )
}
