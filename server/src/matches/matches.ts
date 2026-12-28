import type { MatchStats, Montage, Play, PublicMatch, RoundFact, RoundRecord, ScoreboardRow, TeamLine, WeaponKills, WireLibrary, WireMatch } from '../contract.ts'
import type { Hub } from '../events/hub.ts'
import { gameOf } from '../games/index.ts'
import type { Clock } from '../lib/clock.ts'
import { notFound } from '../lib/refusal.ts'
import type { Store } from '../store/database.ts'
import { MONTAGE, TEAM_MONTAGE, type VideoRow, type Videos } from '../videos/videos.ts'

export interface MatchRow {
  id: string
  player_id: string
  game_id: string
  checksum: string
  map_id: string
  source_id: string
  played_on: string
  us: number
  them: number
  stats: string
  detail: string
  shown_at: string | null
  fresh_at: string | null
  seen_at: string | null
  done_at: string | null
  created_at: string
  /** The teammate whose demo it came from; null for the player's own. */
  uploaded_by: string | null
  claim_code: string | null
}

/** A round as it is kept: for the player's match page, and for the numbers of a team. */
export type RoundNote = RoundRecord & RoundFact

/** What only the numbers of a team need of a line. */
type TeamNumbers = Pick<TeamLine, 'openingWon' | 'openingLost' | 'clutchesWon' | 'clutches' | 'flashAssists'>

/** A line of a scoreboard as it is kept. The account it belongs to tells a team's players apart, and never leaves the server. */
export type BoardLine = ScoreboardRow & { steamId?: string } & Partial<TeamNumbers>

/** What a match's `detail` column holds: the match page, what a team's numbers need, and the kills by weapon for the totals. */
export interface MatchDetail {
  rounds: RoundNote[]
  team: BoardLine[]
  opponents: BoardLine[]
  weapons: WeaponKills[]
  /** The other team's name, when it is a team of its own. */
  opponent?: string
}

/** A game, and a map of it when there is only one to name. */
export interface Place {
  game_id: string
  map_id?: string
}

/** The players' matches as their library shows them. */
export class Matches {
  readonly #db: Store
  readonly #clock: Clock
  readonly #hub: Hub
  readonly #videos: Videos

  constructor(options: { db: Store; clock: Clock; hub: Hub; videos: Videos }) {
    this.#db = options.db
    this.#clock = options.clock
    this.#hub = options.hub
    this.#videos = options.videos
  }

  byId(id: string): MatchRow | undefined {
    return this.#db.prepare<[string], MatchRow>('SELECT * FROM matches WHERE id = ?').get(id)
  }

  /** The match a video was cut from. A montage its player put together comes from none. */
  behind(video: Pick<VideoRow, 'match_id'>): MatchRow | undefined {
    return video.match_id === null ? undefined : this.byId(video.match_id)
  }

  /** Where a video was played. A montage of plays from several maps is only of its game. */
  placeOf(video: Pick<VideoRow, 'id' | 'match_id'>): Place | undefined {
    const places = this.#db
      .prepare<[string | null, string], { game_id: string; map_id: string }>(
        `SELECT DISTINCT game_id, map_id FROM matches
         WHERE id = ? OR id IN (SELECT videos.match_id FROM montage_plays JOIN videos ON videos.id = play_id WHERE montage_id = ?)`,
      )
      .all(video.match_id, video.id)
    const [first] = places
    return first && { game_id: first.game_id, ...(places.length === 1 ? { map_id: first.map_id } : {}) }
  }

  /** The same match can be in several players' libraries, each from their own side: this is the one of this player. */
  find(playerId: string, checksum: string): MatchRow | undefined {
    return this.#db.prepare<[string, string], MatchRow>('SELECT * FROM matches WHERE player_id = ? AND checksum = ?').get(playerId, checksum)
  }

  /** The match behind the link a teammate was sent. */
  byClaim(code: string): MatchRow | undefined {
    return this.#db.prepare<[string], MatchRow>('SELECT * FROM matches WHERE claim_code = ?').get(code)
  }

  /** What a player's upload of this match brought their teammates. */
  broughtBy(uploaderId: string, checksum: string): MatchRow[] {
    return this.#db.prepare<[string, string], MatchRow>('SELECT * FROM matches WHERE uploaded_by = ? AND checksum = ?').all(uploaderId, checksum)
  }

  /** The matches in a player's library, newest first. */
  of(playerId: string): MatchRow[] {
    return this.#db
      .prepare<[string], MatchRow>('SELECT * FROM matches WHERE player_id = ? AND shown_at IS NOT NULL ORDER BY played_on DESC, created_at DESC')
      .all(playerId)
  }

  library(playerId: string): WireLibrary {
    const plays: Record<string, Play> = {}
    const matches = this.of(playerId).map((match): WireMatch => {
      const videos = this.#videos.ofMatch(match.id)
      for (const video of videos) if (video.kind === 'play') plays[video.id] = this.toPlay(video, match)
      const uploadedBy = match.uploaded_by && this.#nameOf(match.uploaded_by)
      return {
        ...this.#shape(match, videos),
        stats: statsOf(match),
        isNew: match.seen_at === null || (match.fresh_at ?? '') > match.seen_at,
        ...(uploadedBy ? { uploadedBy } : {}),
      }
    })
    return { matches, plays }
  }

  /** The player looked at this match: it stops counting as new. */
  markSeen(playerId: string, id: string): void {
    const { changes } = this.#db.prepare('UPDATE matches SET seen_at = ? WHERE id = ? AND player_id = ?').run(this.#clock().toISOString(), id, playerId)
    if (changes === 0) throw notFound()
    this.#hub.tell(playerId, 'library')
  }

  /** Everything that will ever come of this match is here. Videos that were never finished are forgotten. */
  async finish(id: string): Promise<void> {
    const now = this.#clock().toISOString()
    await this.#videos.removeUnfinished(id)
    this.#videos.markBest(id)
    this.#db
      .prepare('UPDATE matches SET done_at = ?, shown_at = coalesce(shown_at, ?), fresh_at = coalesce(fresh_at, ?) WHERE id = ?')
      .run(now, now, now, id)
  }

  /** The demo behind a match is gone. What the player can already see stays; a match with nothing to see goes too. */
  async letGo(id: string): Promise<void> {
    if (this.byId(id)?.shown_at) return this.finish(id)
    await this.#videos.removeUnfinished(id)
    this.#db.prepare('DELETE FROM matches WHERE id = ?').run(id)
  }

  /** A match by what was posted from it: nothing private shows. */
  toPublic(match: MatchRow, posted: readonly VideoRow[], cover: VideoRow): PublicMatch {
    return { ...this.#shape(match, posted), picture: this.#videos.picture(cover) }
  }

  toPlay(video: VideoRow, match: MatchRow): Play {
    return {
      id: video.id,
      matchId: match.id,
      gameId: match.game_id,
      mapId: match.map_id,
      tag: video.tag,
      kinds: JSON.parse(video.kinds) as string[],
      title: video.title,
      round: video.round,
      weapon: video.weapon,
      kills: video.kills,
      durationSec: Math.round(video.duration_sec),
      picture: this.#videos.picture(video),
      video: this.#videos.watch(video),
      best: video.best === 1,
    }
  }

  /** A match as anyone can name it. */
  toFacts(match: MatchRow) {
    return {
      id: match.id,
      gameId: match.game_id,
      mapId: match.map_id,
      sourceId: match.source_id,
      playedOn: match.played_on,
      score: { us: match.us, them: match.them },
    }
  }

  #nameOf(playerId: string): string | undefined {
    return this.#db.prepare<[string], { name: string }>('SELECT name FROM players WHERE id = ?').get(playerId)?.name
  }

  /** The player's own side of it: the team montage is not only theirs, and has its place in the team block. */
  #shape(match: MatchRow, all: readonly VideoRow[]) {
    const videos = all.filter((video) => video.key !== TEAM_MONTAGE)
    const playIds = videos.filter((video) => video.kind === 'play').map((video) => video.id)
    const montage = videos.find((video) => video.key === MONTAGE)
    const cover = videos.find((video) => video.best) ?? videos[0]
    return {
      ...this.toFacts(match),
      playIds,
      ...(montage ? { montage: this.#toMontage(match, montage, playIds) } : {}),
      ...(cover ? { picture: this.#videos.picture(cover) } : {}),
    }
  }

  #toMontage(match: MatchRow, video: VideoRow, playIds: readonly string[]): Montage {
    return {
      id: video.id,
      matchId: match.id,
      durationSec: Math.round(video.duration_sec),
      playIds,
      posted: video.posted_at !== null,
      picture: this.#videos.picture(video),
      video: this.#videos.watch(video),
    }
  }
}

/** The map as players call it: "Inferno". */
export function mapName(match: Pick<MatchRow, 'game_id' | 'map_id'>): string {
  return gameOf(match.game_id)?.mapName(match.map_id) ?? match.map_id
}

/** "Inferno 13–7" */
export function matchName(match: Pick<MatchRow, 'game_id' | 'map_id' | 'us' | 'them'>): string {
  return `${mapName(match)} ${match.us}–${match.them}`
}

export function statsOf(match: MatchRow): MatchStats {
  return JSON.parse(match.stats) as MatchStats
}

export function detailOf(match: MatchRow): MatchDetail {
  return JSON.parse(match.detail) as MatchDetail
}
