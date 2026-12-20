import type { GameDefinition } from '../../config/games'
import type { Demo, Match, Play } from '../../domain/types'

interface Cut {
  kinds: readonly string[]
  tag: string
  title: (spot: string) => string
  kills: number
  weapon: string
  seconds: number
}

/** The kinds of play the pretend server "finds". A kind the game does not know is skipped. */
const CUTS: readonly Cut[] = [
  { kinds: ['4k'], tag: '4K', title: (spot) => `Four ${spot}`, kills: 4, weapon: 'AK-47', seconds: 17 },
  { kinds: ['clutch'], tag: '1v2', title: (spot) => `Clutch 1v2 ${spot}`, kills: 2, weapon: 'M4A1-S', seconds: 15 },
  { kinds: ['awp'], tag: 'AWP', title: (spot) => `Two AWP picks ${spot}`, kills: 2, weapon: 'AWP', seconds: 9 },
  { kinds: ['3k'], tag: '3K', title: (spot) => `Three ${spot}`, kills: 3, weapon: 'AK-47', seconds: 13 },
  { kinds: ['3k', 'pistol'], tag: '3K', title: (spot) => `Pistol round three ${spot}`, kills: 3, weapon: 'USP-S', seconds: 12 },
]

/** A stable number from a text, so the same file always gives the same sample result. */
export function hash(text: string): number {
  let h = 2166136261
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

/** Turns a demo the pretend server has read into a match with its plays and montage. */
export function cutPlays(demo: Demo, header: NonNullable<Demo['match']>, game: GameDefinition): { match: Match; plays: Play[] } {
  const seed = hash(demo.id)
  const map = game.maps.get(header.mapId)
  const rounds = header.score.us + header.score.them
  const usable = CUTS.filter((cut) => cut.kinds.every((kind) => game.playKinds.has(kind)))
  const count = Math.min(usable.length, 2 + (seed % 2))
  const matchId = `m-${demo.id}`

  const plays: Play[] = Array.from({ length: count }, (_, i) => {
    const cut = usable[(seed + i) % usable.length] as Cut
    const spot = map.spots[(seed + i * 3) % map.spots.length] ?? ''
    const picture = map.pictures[(seed + i) % map.pictures.length] ?? { src: '' }
    return {
      id: `${matchId}-p${i + 1}`,
      matchId,
      gameId: game.id,
      mapId: map.id,
      tag: cut.tag,
      kinds: cut.kinds,
      title: cut.title(spot),
      round: Math.max(1, Math.round(((i + 1) * rounds) / (count + 1))),
      weapon: cut.weapon,
      kills: cut.kills,
      durationSec: cut.seconds,
      picture,
      best: false,
    }
  })
  const most = plays.reduce((best, play) => (play.kills > best.kills ? play : best), plays[0] as Play)
  const marked = plays.map((play) => (play === most ? { ...play, best: true } : play))

  const kills = 12 + (seed % 10) + marked.reduce((sum, play) => sum + play.kills, 0)
  const deaths = 10 + (seed % 7)
  const match: Match = {
    id: matchId,
    gameId: game.id,
    mapId: map.id,
    sourceId: header.sourceId,
    playedOn: new Date().toISOString().slice(0, 10),
    score: header.score,
    stats: {
      kills,
      deaths,
      assists: 3 + (seed % 5),
      adr: 70 + (seed % 35),
      headshotKills: Math.round(kills * 0.45),
      kast: 68 + (seed % 20),
      rating: Math.round((0.9 + (kills - deaths) / 40) * 100) / 100,
    },
    playIds: marked.map((play) => play.id),
    isNew: true,
    picture: most.picture,
    ...(marked.length > 1
      ? {
          montage: {
            id: `mt-${matchId}`,
            matchId,
            durationSec: marked.reduce((sum, play) => sum + play.durationSec, 0) + 20,
            playIds: marked.map((play) => play.id),
            posted: false,
            picture: (marked.find((play) => !play.best) ?? most).picture,
          },
        }
      : {}),
  }
  return { match, plays: marked }
}
