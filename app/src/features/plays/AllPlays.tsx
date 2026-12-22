import { useState } from 'react'
import { games } from '../../config/games'
import { mapName, playsOf } from '../../domain/library'
import type { Library, Player } from '../../domain/types'
import { Button } from '../../ui/Button'
import { Chips, type ChipOption } from '../../ui/Chips'
import { PlayCard } from '../../ui/PlayCard'
import { usePhone } from '../../ui/useMediaQuery'
import { useViewer } from '../../viewer/context'
import { playItem } from '../../viewer/items'
import styles from './PlaysPage.module.css'

const PAGE = 12
const ALL = 'all'

/** Every play from every demo, filtered by kind and map. */
export function AllPlays({ library, player }: { library: Library; player: Player }) {
  const viewer = useViewer()
  const phone = usePhone()
  const [kind, setKind] = useState(ALL)
  const [map, setMap] = useState(ALL)
  const [shown, setShown] = useState(PAGE)

  const matchOf = new Map(library.matches.map((match) => [match.id, match]))
  const all = library.matches.flatMap((match) => playsOf(match, library.plays))

  const kindOptions: ChipOption<string>[] = [{ value: ALL, label: 'All', count: all.length }]
  const mapOptions: ChipOption<string>[] = [{ value: ALL, label: 'All maps' }]
  for (const game of games.list()) {
    const ofGame = all.filter((play) => play.gameId === game.id)
    for (const definition of game.playKinds.list()) {
      const found = ofGame.filter((play) => play.kinds.includes(definition.id)).length
      if (found) kindOptions.push({ value: definition.id, label: definition.plural, count: found })
    }
    for (const definition of game.maps.list()) {
      if (ofGame.some((play) => play.mapId === definition.id)) mapOptions.push({ value: definition.id, label: definition.name })
    }
  }

  const filtered = all.filter((play) => (kind === ALL || play.kinds.includes(kind)) && (map === ALL || play.mapId === map))
  const visible = filtered.slice(0, shown)
  const watch = (index: number) =>
    viewer.open(
      filtered.map((play) => playItem(play, matchOf.get(play.matchId), player)),
      index,
    )

  const choose = (set: (value: string) => void) => (value: string) => {
    set(value)
    setShown(PAGE)
  }

  if (all.length === 0) {
    return (
      <div className={styles.empty}>
        <p className="soft">Your plays show up here.</p>
      </div>
    )
  }

  return (
    <div className={styles.allPlays}>
      <div className={styles.filters}>
        <Chips label="Kind of play" options={kindOptions} value={kind} onChange={choose(setKind)} scroll={phone} />
        {mapOptions.length > 2 && <Chips label="Map" options={mapOptions} value={map} onChange={choose(setMap)} scroll={phone} />}
      </div>
      {filtered.length === 0 ? (
        <div className={styles.empty}>
          <p className="soft">No plays like that yet.</p>
          <Button
            size="sm"
            onClick={() => {
              setKind(ALL)
              setMap(ALL)
            }}
          >
            Show all plays
          </Button>
        </div>
      ) : (
        <ul className={styles.allGrid} aria-label="Plays">
          {visible.map((play, index) => (
            <li key={play.id}>
              <PlayCard
                play={play}
                meta={`${mapName(play.gameId, play.mapId)} · Round ${play.round}`}
                onOpen={() => watch(index)}
              />
            </li>
          ))}
        </ul>
      )}
      {shown < filtered.length && (
        <Button className={styles.more} onClick={() => setShown((was) => was + PAGE)}>
          Show more plays
        </Button>
      )}
    </div>
  )
}
