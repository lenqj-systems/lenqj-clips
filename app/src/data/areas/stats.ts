import type { AimData, FriendsData, MatchStatsDetail, PositionsData, StatsOverview } from '../../domain/stats'
import type { GameId } from '../../domain/types'

/**
 * Stats: the player's numbers over time, one match in depth, where they get their kills, friends
 * compared, and aim. Screens reach it as `adapter.stats`; it tells changes on the 'stats' topic, and
 * its numbers follow the library, so screens listen to 'library' too.
 */
export interface StatsData {
  /** The player's numbers in a game, across every match read so far. Undefined before the first match. */
  getOverview(gameId: GameId): Promise<StatsOverview | undefined>
  /** One match in full: every round and both teams. Undefined for a match that is not the player's. */
  getMatchStats(matchId: string): Promise<MatchStatsDetail | undefined>
  /** Where the player kills and dies, map by map. */
  getPositions(gameId: GameId): Promise<PositionsData>
  getAim(gameId: GameId): Promise<AimData | undefined>
  /** The player and the friends who follow them back, with the same numbers. */
  getFriends(gameId: GameId): Promise<FriendsData>
}
