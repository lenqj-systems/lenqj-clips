import { pathTo } from '../../app/features'
import { useSessionState } from '../../app/session'
import { together, useLibrary } from '../../data/hooks'
import { measureOf } from '../../domain/stats'
import { count, shortDate } from '../../domain/format'
import { mapName, matchTitle } from '../../domain/library'
import { shortRecord } from '../../domain/outcome'
import type { Match } from '../../domain/types'
import { DidNotLoad } from '../../parts/DidNotLoad'
import { Section } from '../../ui/Section'
import { usePhone } from '../../ui/useMediaQuery'
import { SUMMARY_MEASURES } from './measures'
import { BarList } from './parts/BarList'
import { MatchList } from './parts/MatchList'
import overviewStyles from './parts/Overview.module.css'
import { MoreLink, PlayGrid } from './parts/PlayGrid'
import { ProgressChart } from './parts/ProgressChart'
import { Tiles, type Tile } from '../../ui/Tiles'
import { TrustCard } from './parts/TrustCard'
import { StatsEmpty, StatsFrame } from './StatsFrame'
import styles from './StatsPage.module.css'
import { useStatsGame, useStatsOverview } from './useStats'

const BEST = 6

/** Stats: the player's numbers across every match, how they move, and the matches behind them. */
export default function StatsPage() {
  const { session } = useSessionState()
  const game = useStatsGame()
  const overview = useStatsOverview(game)
  const library = useLibrary()
  const phone = usePhone()

  const body = () => {
    const asked = together(overview, library)
    if (asked.error !== undefined) return <DidNotLoad what="Your stats" retry={asked.retry} />
    if (asked.loading || !library.data || !session) return null
    const data = overview.data
    if (!data) return <StatsEmpty />

    const lib = library.data
    const matches = data.matchIds.flatMap((id) => lib.matches.find((match) => match.id === id) ?? [])
    const tiles: Tile[] = SUMMARY_MEASURES.flatMap(([id, measure]) => {
      const value = measureOf(data.summary, id)
      if (value === undefined) return []
      const last = data.change && id !== 'matches' ? measureOf(data.change.last, id) : undefined
      const previous = data.change && id !== 'matches' ? measureOf(data.change.previous, id) : undefined
      const delta = last !== undefined && previous !== undefined ? last - previous : undefined
      return [{ label: measure.label, value: measure.format(value), ...(delta === undefined ? {} : { change: { text: measure.change(delta), up: delta >= 0 } }) }]
    })
    const matchOf = new Map<string, Match>(matches.map((match) => [match.id, match]))
    const best = data.bestPlayIds.slice(0, BEST).flatMap((id) => lib.plays[id] ?? [])
    const topKills = Math.max(1, ...data.weapons.map((w) => w.kills))
    const allKills = data.weapons.reduce((sum, w) => sum + w.kills, 0) || 1
    const allPlays = pathTo('plays')

    return (
      <>
        <Tiles
          tiles={tiles}
          caption={data.change ? `Change: your last ${data.change.size} matches against the ${data.change.size} before` : undefined}
        />
        <div className={`${overviewStyles.row} ${styles.panels}`}>
          <ProgressChart matches={[...matches].reverse()} />
          {data.trust && <TrustCard trust={data.trust} />}
        </div>
        <div className={`${overviewStyles.row} ${styles.second}`}>
          <BarList
            id="stats-maps"
            title="Wins by map"
            ofWhole
            nameWidth="110px"
            phoneNameWidth="84px"
            rows={data.maps.map((map) => {
              const share = map.won / map.matches
              return {
                key: map.mapId,
                name: (
                  <>
                    {mapName(game, map.mapId)}
                    <small>{count(map.matches, 'match', 'matches')}</small>
                  </>
                ),
                share,
                figures: [`${Math.round(share * 100)}%`, shortRecord({ ...map, drawn: map.matches - map.won - map.lost })],
              }
            })}
          />
          <BarList
            id="stats-weapons"
            title="Kills by weapon"
            nameWidth="140px"
            phoneNameWidth="96px"
            rows={data.weapons.map((weapon) => ({
              key: weapon.weapon,
              name: weapon.weapon,
              share: weapon.kills / topKills,
              figures: [`${Math.round((weapon.kills / allKills) * 100)}%`, String(weapon.kills)],
            }))}
          />
        </div>
        {best.length > 0 && (
          <Section
            title="Best plays"
            className={styles.section}
            aside={allPlays && <MoreLink to={`${allPlays}?tab=all`}>{phone ? 'All' : 'All plays'}</MoreLink>}
          >
            <PlayGrid
              plays={best}
              library={lib}
              player={session.player}
              label="Best plays"
              facts={(play) => {
                const match = matchOf.get(play.matchId)
                return match ? [matchTitle(match), shortDate(match.playedOn)] : [mapName(play.gameId, play.mapId)]
              }}
            />
          </Section>
        )}
        <div className={styles.section}>
          <MatchList matches={matches} />
        </div>
      </>
    )
  }

  return <StatsFrame title="Stats">{body()}</StatsFrame>
}
