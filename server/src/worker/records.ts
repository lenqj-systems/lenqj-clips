import type { MatchStats, ScoreboardRow } from '../contract.ts'
import { byScore, type MatchFacts, type ScoreboardFacts } from '../games/facts.ts'
import { gameOf, type GameRules } from '../games/index.ts'
import type { Clock } from '../lib/clock.ts'
import { newId } from '../lib/ids.ts'
import { Refusal } from '../lib/refusal.ts'
import { matchName, type MatchDetail, type MatchRow } from '../matches/matches.ts'
import type { PlayerRow } from '../players/players.ts'
import type { Store } from '../store/database.ts'
import { MONTAGE, TEAM_MONTAGE, type VideoRow, type Videos } from '../videos/videos.ts'

/** How a match got into a player's library, when it was not by their own upload. */
export interface Origin {
  uploadedBy: string
  /** For a player who has not signed in yet: the code of the link to it. */
  claimCode: string | null
}

type ComingVideo = Pick<VideoRow, 'kind' | 'match_id' | 'player_id' | 'key' | 'title'> & Partial<VideoRow>

/** Writes down what the engine says about a match, from the side of one of its players: the match and its videos to come. */
export class Records {
  readonly #db: Store
  readonly #clock: Clock
  readonly #videos: Videos

  constructor(options: { db: Store; clock: Clock; videos: Videos }) {
    this.#db = options.db
    this.#clock = options.clock
    this.#videos = options.videos
  }

  /** Saves the match under this id. One that is there already keeps its finished videos, and the link that was sent for it. */
  save(id: string, player: PlayerRow, facts: MatchFacts, origin?: Origin): void {
    const game = gameOf(facts.gameId)
    const own = facts.team.find((row) => row.steamId === player.steam_id)
    if (!game || !own) throw new Refusal(400, 'invalid', { problems: 'the match is not this player’s, or of no game the site knows' })
    this.#db.transaction(() => {
      this.#saveMatch(id, player, facts, { game, own, origin })
      this.#savePlays(id, player, facts, game)
    })()
  }

  /** The video a whole team will have together, in the library of whoever uploaded the demo. */
  addTeamMontage(match: MatchRow): void {
    this.#add({ kind: 'montage', match_id: match.id, player_id: match.player_id, key: TEAM_MONTAGE, title: `${matchName(match)} team montage` })
  }

  #saveMatch(id: string, player: PlayerRow, facts: MatchFacts, { game, own, origin }: { game: GameRules; own: ScoreboardFacts; origin: Origin | undefined }): void {
    const stats: MatchStats = {
      kills: own.kills,
      deaths: own.deaths,
      assists: own.assists,
      adr: Math.round(own.adr),
      headshotKills: own.headshotKills,
      kast: Math.round(own.kast),
      rating: round2(own.rating),
    }
    const board = (rows: readonly ScoreboardFacts[]) => [...rows].sort(byScore).map((row) => toBoardRow(row, player.steam_id))
    const detail: MatchDetail = {
      rounds: facts.rounds,
      team: board(facts.team),
      opponents: board(facts.opponents),
      weapons: facts.weapons.map(({ weapon, kills }) => ({ weapon: game.weaponName(weapon), kills })),
    }
    this.#db
      .prepare(
        `INSERT INTO matches (id, player_id, game_id, checksum, map_id, source_id, played_on, us, them, stats, detail, created_at, uploaded_by, claim_code)
         VALUES (@id, @player_id, @game_id, @checksum, @map_id, @source_id, @played_on, @us, @them, @stats, @detail, @created_at, @uploaded_by, @claim_code)
         ON CONFLICT (id) DO UPDATE SET map_id = @map_id, source_id = @source_id, played_on = @played_on, us = @us, them = @them, stats = @stats, detail = @detail,
           uploaded_by = @uploaded_by, claim_code = coalesce(claim_code, @claim_code)`,
      )
      .run({
        id,
        player_id: player.id,
        game_id: facts.gameId,
        checksum: facts.checksum,
        map_id: game.mapId(facts.map),
        source_id: game.sourceId(facts.source, facts.mode),
        played_on: new Date(facts.playedOn).toISOString(),
        us: facts.score.us,
        them: facts.score.them,
        stats: JSON.stringify(stats),
        detail: JSON.stringify(detail),
        created_at: this.#clock().toISOString(),
        uploaded_by: origin?.uploadedBy ?? null,
        claim_code: origin?.claimCode ?? null,
      })
  }

  #savePlays(matchId: string, player: PlayerRow, facts: MatchFacts, game: GameRules): void {
    const theirs = { match_id: matchId, player_id: player.id }
    for (const play of facts.plays) {
      const { tag, title, weapon, kinds, weight } = game.describe(play)
      this.#add({
        ...theirs,
        kind: 'play',
        key: play.key,
        title,
        duration_sec: play.durationSec,
        round: play.round,
        tag,
        weapon,
        kills: play.kills.length,
        weight,
        kinds: JSON.stringify(kinds),
      })
    }
    if (facts.plays.length > 0) {
      const name = matchName({ game_id: facts.gameId, map_id: game.mapId(facts.map), us: facts.score.us, them: facts.score.them })
      this.#add({ ...theirs, kind: 'montage', key: MONTAGE, title: `${name} montage` })
    }
    this.#videos.markBest(matchId)
  }

  #add(video: ComingVideo): void {
    this.#db
      .prepare(
        `INSERT INTO videos (id, kind, match_id, player_id, key, title, duration_sec, round, tag, weapon, kills, weight, kinds)
         VALUES (@id, @kind, @match_id, @player_id, @key, @title, @duration_sec, @round, @tag, @weapon, @kills, @weight, @kinds)
         ON CONFLICT (match_id, key) DO UPDATE SET title = @title, round = @round, tag = @tag, weapon = @weapon, kills = @kills, weight = @weight, kinds = @kinds`,
      )
      .run({ duration_sec: 0, round: 0, tag: '', weapon: '', kills: 0, weight: 0, kinds: '[]', ...video, id: newId() })
  }
}

function toBoardRow(row: ScoreboardFacts, ownSteamId: string): ScoreboardRow {
  return {
    name: row.name,
    you: row.steamId === ownSteamId,
    kills: row.kills,
    deaths: row.deaths,
    assists: row.assists,
    adr: Math.round(row.adr),
    headshots: row.kills > 0 ? Math.round((row.headshotKills / row.kills) * 100) : 0,
    kast: Math.round(row.kast),
    rating: round2(row.rating),
  }
}

function round2(value: number): number {
  return Math.round(value * 100) / 100
}
