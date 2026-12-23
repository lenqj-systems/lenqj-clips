import { useState } from 'react'
import { useSessionState } from '../../app/session'
import { useUpload } from '../../app/upload'
import { games } from '../../config/games'
import { together, useLibrary } from '../../data/hooks'
import type { PositionsMap, Side } from '../../domain/stats'
import { amount, known, type Fact } from '../../domain/format'
import { matchTitle } from '../../domain/library'
import type { GameId, Library } from '../../domain/types'
import type { Player } from '../../domain/types'
import { DidNotLoad } from '../../parts/DidNotLoad'
import { Button } from '../../ui/Button'
import { Chips, type ChipOption } from '../../ui/Chips'
import { cx } from '../../ui/cx'
import { Facts } from '../../ui/Facts'
import { MapPlan, type MapMarker } from '../../ui/MapPlan'
import { usePhone } from '../../ui/useMediaQuery'
import { AreaList, type AreaRow } from './parts/AreaList'
import panel from './parts/Panel.module.css'
import { PlayGrid, TitleLine } from './parts/PlayGrid'
import styles from './parts/Positions.module.css'
import { StatsEmpty, StatsFrame } from './StatsFrame'
import { usePositions, useStatsGame } from './useStats'

type SideFilter = 'all' | Side
type Kind = 'kill' | 'death'

const SIDES = [
  { value: 'all', label: 'Both', said: 'Both sides' },
  { value: 'T', label: 'T' },
  { value: 'CT', label: 'CT' },
] as const satisfies readonly ChipOption<SideFilter>[]

const KINDS = [
  { value: 'kill', label: 'Kills' },
  { value: 'death', label: 'Deaths' },
] as const satisfies readonly ChipOption<Kind>[]

const MORE = ['', 'one more match', 'two more matches', 'three more matches', 'four more matches']

/** Positions: where on each map the player kills and dies, area by area, and the plays from each area. */
export default function StatsPositionsPage() {
  const { session } = useSessionState()
  const game = useStatsGame()
  const positions = usePositions(game)
  const library = useLibrary()
  const phone = usePhone()
  const [mapId, setMapId] = useState<string>()
  const [side, setSide] = useState<SideFilter>('all')
  const [kind, setKind] = useState<Kind>('kill')
  const [zone, setZone] = useState<string>()

  const body = () => {
    const asked = together(positions, library)
    if (asked.error !== undefined) return <DidNotLoad what="Your positions" retry={asked.retry} />
    if (asked.loading || !library.data || !session) return null
    const maps = positions.data?.maps ?? []
    if (maps.length === 0) return <StatsEmpty />

    const map = maps.find((entry) => entry.mapId === mapId) ?? maps.find((entry) => entry.areas) ?? maps[0]
    if (!map) return null
    const mapLabel = (id: string) => (games.get(game).maps.has(id) ? games.get(game).maps.get(id).name : id)

    return (
      <>
        <div className={styles.filters}>
          <Chips
            label="Map"
            size="sm"
            scroll={phone}
            options={maps.map((entry) => ({ value: entry.mapId, label: mapLabel(entry.mapId), count: entry.matches }))}
            value={map.mapId}
            onChange={(id) => {
              setMapId(id)
              setZone(undefined)
            }}
          />
          <div className={styles.choices}>
            <Chips label="Side" size="sm" options={SIDES} value={side} onChange={setSide} />
            <Chips label="Show" size="sm" options={KINDS} value={kind} onChange={setKind} />
          </div>
        </div>
        {map.areas && map.marks ? (
          <MapView
            game={game}
            map={map}
            name={mapLabel(map.mapId)}
            side={side}
            kind={kind}
            zone={zone}
            onZone={setZone}
            library={library.data}
            player={session.player}
          />
        ) : (
          <Locked map={map} name={mapLabel(map.mapId)} />
        )}
      </>
    )
  }

  return <StatsFrame title="Positions">{body()}</StatsFrame>
}

interface MapViewProps {
  game: GameId
  map: PositionsMap
  name: string
  side: SideFilter
  kind: Kind
  zone: string | undefined
  onZone: (zoneId: string) => void
  library: Library
  player: Player
}

function MapView({ game, map, name, side, kind, zone, onZone, library, player }: MapViewProps) {
  const phone = usePhone()
  const areas = map.areas ?? []
  const plan = games.get(game).maps.get(map.mapId).plan ?? []
  const shown = (map.marks ?? []).filter((mark) => side === 'all' || mark.side === side)
  const counts = new Map(areas.map((area) => [area.zoneId, { kills: 0, deaths: 0 }]))
  for (const mark of shown) {
    const count = counts.get(mark.zoneId)
    if (!count) continue
    if (mark.kind === 'kill') count.kills += 1
    else count.deaths += 1
  }
  const value = (zoneId: string) => {
    const count = counts.get(zoneId)
    return count ? (kind === 'kill' ? count.kills : count.deaths) : 0
  }
  // Busiest first for what is shown; areas tied keep the map's order.
  const order = areas.map((area, i) => ({ area, i })).sort((a, b) => value(b.area.zoneId) - value(a.area.zoneId) || a.i - b.i)
  const picked = areas.find((area) => area.zoneId === zone) ?? order[0]?.area
  const top = Math.max(1, ...areas.map((area) => value(area.zoneId)))
  const total = areas.reduce((sum, area) => sum + value(area.zoneId), 0)
  const sideText = side === 'all' ? '' : `, ${side} side`
  const noun = kind === 'kill' ? 'kills' : 'deaths'

  const rows: AreaRow[] = order.map(({ area }) => ({
    zoneId: area.zoneId,
    name: area.name,
    kills: counts.get(area.zoneId)?.kills ?? 0,
    deaths: counts.get(area.zoneId)?.deaths ?? 0,
    plays: area.playIds.length,
    share: value(area.zoneId) / top,
  }))
  const markers: MapMarker[] = shown
    .filter((mark) => mark.kind === kind)
    .map((mark, i) => ({
      id: String(i),
      x: mark.x,
      y: mark.y,
      className: cx(kind === 'kill' ? styles.kill : styles.death, mark.zoneId === picked?.zoneId && styles.inPicked),
    }))
  const pickedCount = picked ? counts.get(picked.zoneId) : undefined
  const plays = (picked?.playIds ?? []).flatMap((id) => library.plays[id] ?? [])

  return (
    <>
      <div className={styles.layout}>
        <section aria-label={`${name} plan`} className={cx(panel.panel, styles.map)}>
          <div className={styles.planBox}>
            <MapPlan
              label={`${name}: where you ${kind === 'kill' ? 'kill' : 'die'}${sideText}. Pick an area to see its plays.`}
              zones={plan}
              picked={picked?.zoneId}
              onPick={onZone}
              zoneLabel={(z) => {
                const count = counts.get(z.id)
                return `${z.name}: ${count?.kills ?? 0} kills, ${count?.deaths ?? 0} deaths${sideText}`
              }}
              names={phone ? 'picked' : 'all'}
              markers={markers}
            />
          </div>
          <p className={cx(styles.legend, 'num')}>
            <span aria-hidden="true" className={cx(styles.key, kind === 'death' && styles.keyDeath)} />
            {total} {noun} on {name}
            {sideText}
          </p>
        </section>
        <section aria-labelledby="stats-areas" className={cx(panel.panel, styles.areas)}>
          <div className={styles.columns}>
            <h2 id="stats-areas" className={panel.title}>
              Areas
            </h2>
            <span>Kills</span>
            <span>Deaths</span>
          </div>
          <AreaList rows={rows} kind={kind} picked={picked?.zoneId} onPick={onZone} sideText={sideText} />
        </section>
      </div>
      {picked && (
        <section aria-labelledby="stats-zone" className={styles.zone}>
          <TitleLine id="stats-zone" title={picked.name}>
            <Facts
              facts={known<Fact>(
                amount(pickedCount?.kills ?? 0, 'kill'),
                amount(pickedCount?.deaths ?? 0, 'death'),
                side !== 'all' && `${side} side`,
              )}
            />
          </TitleLine>
          {plays.length > 0 ? (
            <div className={styles.zoneGrid}>
              <PlayGrid
                plays={plays}
                library={library}
                player={player}
                label={`Plays from ${picked.name}`}
                facts={(play) => {
                  const match = library.matches.find((m) => m.id === play.matchId)
                  return known(match && matchTitle(match), `Round ${play.round}`)
                }}
              />
            </div>
          ) : (
            <p className={styles.none}>No plays from {picked.name} yet.</p>
          )}
        </section>
      )}
    </>
  )
}

/** A map with too few matches to say where the player kills, or one not drawn yet. */
function Locked({ map, name }: { map: PositionsMap; name: string }) {
  const upload = useUpload()
  const missing = map.needed - map.matches
  if (missing <= 0) {
    return (
      <section aria-labelledby="stats-locked" className={cx(panel.panel, styles.locked)}>
        <h2 id="stats-locked" className={styles.lockedMap}>
          {name}
        </h2>
        <p className={styles.more}>Where you kill on {name} shows up here soon.</p>
      </section>
    )
  }
  return (
    <section aria-labelledby="stats-locked" className={cx(panel.panel, styles.locked)}>
      <h2 id="stats-locked" className={styles.lockedMap}>
        {name}
      </h2>
      <div className={styles.progress}>
        <span aria-hidden="true" className={styles.progressTrack}>
          <span className={styles.progressFill} style={{ width: `${Math.round((map.matches / map.needed) * 100)}%` }} />
        </span>
        <p className="num">
          {map.matches} of {map.needed} matches
        </p>
      </div>
      <p className={styles.more}>
        Play {MORE[missing] ?? `${missing} more matches`} on {name} to see where you kill.
      </p>
      <Button variant="next" icon="upload" className={styles.lockedButton} onClick={upload.pick}>
        Upload a demo
      </Button>
    </section>
  )
}
