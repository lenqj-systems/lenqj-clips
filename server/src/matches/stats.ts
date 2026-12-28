import { recentChange, summarize, won } from '../contract.ts'
import type { GameId, MatchStatsDetail, ProfileStats, ScoreboardRow, StatsOverview, WeaponKills } from '../contract.ts'
import type { Store } from '../store/database.ts'
import { detailOf, statsOf, type BoardLine, type Matches, type MatchRow } from './matches.ts'

/** The weapons named one by one; the rest are counted together. */
const WEAPONS_NAMED = 7
const BEST_PLAYS = 12

/** A player's numbers, always worked out from the matches in their library. */
export class Stats {
  readonly #db: Store
  readonly #matches: Matches

  constructor(db: Store, matches: Matches) {
    this.#db = db
    this.#matches = matches
  }

  overview(playerId: string, gameId: GameId): StatsOverview | undefined {
    const matches = this.#matches.of(playerId).filter((match) => match.game_id === gameId)
    const played = matches.map(numbers)
    const summary = summarize(played)
    if (!summary) return undefined
    const change = recentChange(played)
    return {
      gameId,
      matchIds: matches.map((match) => match.id),
      summary,
      ...(change ? { change } : {}),
      maps: mapRecords(matches),
      weapons: weaponKills(matches),
      bestPlayIds: this.#bestPlays(playerId, gameId),
    }
  }

  match(playerId: string, matchId: string): MatchStatsDetail | undefined {
    const match = this.#matches.byId(matchId)
    if (match?.player_id !== playerId || match.shown_at === null) return undefined
    const { rounds, team, opponents } = detailOf(match)
    return {
      matchId,
      rounds: rounds.map(({ won, kills }) => ({ won, kills })),
      team: team.map(toRow),
      opponents: opponents.map(toRow),
    }
  }

  /** The numbers for a player's public page, once they have a match that carries all of them. */
  profile(playerId: string): ProfileStats | undefined {
    const summary = summarize(this.#matches.of(playerId).map(numbers))
    if (summary?.rating === undefined || summary.adr === undefined || summary.headshots === undefined) return undefined
    return {
      matches: summary.matches,
      rating: summary.rating,
      kd: summary.kd,
      adr: summary.adr,
      headshotPercent: Math.round(summary.headshots),
      winPercent: Math.round(summary.winRate),
    }
  }

  #bestPlays(playerId: string, gameId: GameId): string[] {
    return this.#db
      .prepare<[string, string, number], { id: string }>(
        `SELECT v.id FROM videos v JOIN matches m ON m.id = v.match_id
         WHERE v.player_id = ? AND m.game_id = ? AND v.kind = 'play' AND v.ready_at IS NOT NULL
         ORDER BY v.weight DESC, m.played_on DESC LIMIT ?`,
      )
      .all(playerId, gameId, BEST_PLAYS)
      .map((row) => row.id)
  }
}

/** A line as the match page shows it: whose account it is stays here. */
function toRow({ name, you, kills, deaths, assists, adr, headshots, kast, rating }: BoardLine): ScoreboardRow {
  return { name, you, kills, deaths, assists, adr, headshots, kast, rating }
}

function numbers(match: MatchRow) {
  return { score: { us: match.us, them: match.them }, stats: statsOf(match) }
}

/** Most played first. */
function mapRecords(matches: readonly MatchRow[]): StatsOverview['maps'] {
  const maps = new Map<string, { mapId: string; matches: number; won: number; lost: number }>()
  for (const match of matches) {
    const record = maps.get(match.map_id) ?? { mapId: match.map_id, matches: 0, won: 0, lost: 0 }
    record.matches += 1
    if (won({ score: { us: match.us, them: match.them } })) record.won += 1
    else if (match.us < match.them) record.lost += 1
    maps.set(match.map_id, record)
  }
  return [...maps.values()].sort((a, b) => b.matches - a.matches)
}

/** Most used first; past the first few, the rest together as "Other". */
function weaponKills(matches: readonly MatchRow[]): WeaponKills[] {
  const totals = new Map<string, number>()
  for (const { weapon, kills } of matches.flatMap((match) => detailOf(match).weapons)) totals.set(weapon, (totals.get(weapon) ?? 0) + kills)
  const all = [...totals].map(([weapon, kills]) => ({ weapon, kills })).sort((a, b) => b.kills - a.kills)
  const other = all.slice(WEAPONS_NAMED).reduce((sum, { kills }) => sum + kills, 0)
  return [...all.slice(0, WEAPONS_NAMED), ...(other > 0 ? [{ weapon: 'Other', kills: other }] : [])]
}
