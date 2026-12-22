import type { MatchStats, Montage, Play, PublicMatch, RoundRecord, ScoreboardRow, WeaponKills, WireLibrary, WireMatch } from '../contract.ts'
import type { Hub } from '../events/hub.ts'
import type { Clock } from '../lib/clock.ts'
import { notFound } from '../lib/refusal.ts'
import type { Store } from '../store/database.ts'
import type { VideoRow, Videos } from '../videos/videos.ts'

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
}

/** What a match's `detail` column holds: the match page, and the kills by weapon for the totals. */
export interface MatchDetail {
  rounds: RoundRecord[]
  team: ScoreboardRow[]
  opponents: ScoreboardRow[]
  weapons: WeaponKills[]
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
      return {
        ...this.#shape(match, videos),
        stats: statsOf(match),
        isNew: match.seen_at === null || (match.fresh_at ?? '') > match.seen_at,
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

  #shape(match: MatchRow, videos: readonly VideoRow[]) {
    const playIds = videos.filter((video) => video.kind === 'play').map((video) => video.id)
    const montage = videos.find((video) => video.kind === 'montage')
    const cover = videos.find((video) => video.best) ?? videos[0]
    return {
      id: match.id,
      gameId: match.game_id,
      mapId: match.map_id,
      sourceId: match.source_id,
      playedOn: match.played_on,
      score: { us: match.us, them: match.them },
      playIds,
      ...(montage ? { montage: this.#toMontage(montage, playIds) } : {}),
      ...(cover ? { picture: this.#videos.picture(cover) } : {}),
    }
  }

  #toMontage(video: VideoRow, playIds: readonly string[]): Montage {
    return {
      id: video.id,
      matchId: video.match_id,
      durationSec: Math.round(video.duration_sec),
      playIds,
      posted: video.posted_at !== null,
      picture: this.#videos.picture(video),
      video: this.#videos.watch(video),
    }
  }
}

export function statsOf(match: MatchRow): MatchStats {
  return JSON.parse(match.stats) as MatchStats
}

export function detailOf(match: MatchRow): MatchDetail {
  return JSON.parse(match.detail) as MatchDetail
}
