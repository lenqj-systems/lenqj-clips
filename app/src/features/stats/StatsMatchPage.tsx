import { useParams } from 'react-router-dom'
import { pathTo } from '../../app/features'
import { useSessionState } from '../../app/session'
import { usePageTitle } from '../../app/usePageTitle'
import { games } from '../../config/games'
import { useLibrary } from '../../data/hooks'
import { won } from '../../domain/stats'
import { count, duration, score } from '../../domain/format'
import { matchTitle, playsOf, roundFacts, whereAndWhen } from '../../domain/library'
import type { Play } from '../../domain/types'
import { DidNotLoad } from '../../parts/DidNotLoad'
import { Missing } from '../../parts/Missing'
import { Button } from '../../ui/Button'
import { cx } from '../../ui/cx'
import { PageHead } from '../../ui/PageHead'
import { Scoreboards } from '../../ui/Scoreboards'
import { Section } from '../../ui/Section'
import { usePhone } from '../../ui/useMediaQuery'
import { useViewer } from '../../viewer/context'
import { montageItem, playItem } from '../../viewer/items'
import { SUMMARY_MEASURES } from './measures'
import frame from './StatsFrame.module.css'
import styles from './parts/Match.module.css'
import { MoreLink, PlayGrid } from './parts/PlayGrid'
import { ResultPill } from '../../ui/ResultPill'
import { RoundsStrip } from './parts/RoundsStrip'
import { Tiles, type Tile } from '../../ui/Tiles'
import { useMatchStats, useStatsOverview } from './useStats'

const measure = (id: string) => SUMMARY_MEASURES.find(([key]) => key === id)?.[1]

/** One match in depth: the player's numbers against their average, every round, both teams, and its plays. */
export default function StatsMatchPage() {
  const { matchId = '' } = useParams()
  const { session } = useSessionState()
  const library = useLibrary()
  const detail = useMatchStats(matchId)
  const viewer = useViewer()
  const phone = usePhone()
  const match = library.data?.matches.find((m) => m.id === matchId)
  const overview = useStatsOverview(match?.gameId ?? games.list()[0]?.id ?? 'cs2')
  usePageTitle(match ? `${matchTitle(match)} stats` : 'Stats')
  const stats = pathTo('stats')

  if (!session) return null
  if (!match || !library.data) {
    return (
      <Missing
        waiting={library.loading}
        error={library.error}
        retry={library.retry}
        line="This match isn’t in your stats."
        next={{ to: stats, label: 'Go to Stats' }}
      />
    )
  }

  const lib = library.data
  const player = session.player
  const plays = playsOf(match, lib.plays)
  const average = overview.data?.summary
  const win = won(match)
  const s = match.stats
  const vsAverage = (id: 'rating' | 'adr' | 'headshots', value: number | undefined): Tile['change'] => {
    const m = measure(id)
    const mean = average?.[id]
    if (!m || value === undefined || mean === undefined) return undefined
    return { text: m.change(value - mean), up: value >= mean }
  }
  const headshots = s.headshotKills === undefined || s.kills === 0 ? undefined : (s.headshotKills / s.kills) * 100
  const tiles: Tile[] = [
    ...(s.rating === undefined ? [] : [{ label: 'Rating', value: s.rating.toFixed(2), change: vsAverage('rating', s.rating) }]),
    { label: 'K–D', value: score(s.kills, s.deaths) },
    ...(s.adr === undefined ? [] : [{ label: 'ADR', value: String(s.adr), change: vsAverage('adr', s.adr) }]),
    ...(headshots === undefined ? [] : [{ label: 'Headshots', value: `${Math.round(headshots)}%`, change: vsAverage('headshots', headshots) }]),
    ...(s.kast === undefined ? [] : [{ label: 'KAST', value: `${s.kast}%` }]),
  ].map((tile) => (tile.change ? tile : { label: tile.label, value: tile.value }))
  const items = plays.map((play) => playItem(play, match, player))
  const watch = (play: Play) => viewer.open(items, Math.max(0, plays.indexOf(play)))
  const montage = montageItem(match, player)
  const myPlays = pathTo('plays')

  const boardBlock = detail.data && (
    <div className={styles.boards}>
      <Scoreboards
        sides={[
          { title: 'Your team', score: match.score.us, rows: detail.data.team },
          { title: 'Their team', score: match.score.them, rows: detail.data.opponents },
        ]}
      />
    </div>
  )
  const playsBlock =
    plays.length > 0 ? (
      <Section
        title="Your plays"
        count={plays.length}
        className={styles.plays}
        aside={
          <span className={styles.aside}>
            {montage && match.montage && (
              <Button
                size="sm"
                icon="play"
                onClick={() => viewer.open([montage], 0)}
                aria-label={`Watch your montage, ${count(match.montage.playIds.length, 'play', 'plays')}, ${duration(match.montage.durationSec)}`}
              >
                Montage
                <span className={cx(styles.length, 'num')}>{duration(match.montage.durationSec)}</span>
              </Button>
            )}
            {myPlays && <MoreLink to={myPlays}>My plays</MoreLink>}
          </span>
        }
      >
        <PlayGrid plays={plays} library={lib} player={player} label="Your plays" columns={7} facts={roundFacts} />
      </Section>
    ) : (
      <p className={styles.none}>No plays in this one. {games.get(match.gameId).playRule}</p>
    )

  return (
    <div className={cx('page', frame.root)}>
      <PageHead title={matchTitle(match)} back={{ to: stats, label: 'Stats' }} tag={<ResultPill win={win} large />}>
        {whereAndWhen(match)}
      </PageHead>
      <Tiles tiles={tiles} framed caption={average ? 'Change: this match against your average' : undefined} />

      {detail.data && (
        <div className={styles.rounds}>
          <RoundsStrip rounds={detail.data.rounds} roundsPerHalf={games.get(match.gameId).roundsPerHalf} plays={plays} onWatch={watch} />
        </div>
      )}
      {detail.error !== undefined && !detail.data && <DidNotLoad what="The rounds" retry={detail.retry} />}

      {phone ? playsBlock : boardBlock}
      {phone ? boardBlock : playsBlock}
    </div>
  )
}
