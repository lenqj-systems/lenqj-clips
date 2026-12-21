import { useCallback } from 'react'
import { games } from '../../config/games'
import type { Topic } from '../../data/adapter'
import { useAdapter, useResource } from '../../data/hooks'
import type { GameId } from '../../domain/types'

/** Stats follow the library: a demo read on the server changes them. */
const STATS: readonly Topic[] = ['stats', 'library', 'session']

/**
 * The game Stats show. One game is supported today; a game picker comes with the second, and the
 * pages already ask for numbers by game.
 */
export function useStatsGame(): GameId {
  const [first] = games.list()
  return first?.id ?? 'cs2'
}

export function useStatsOverview(gameId: GameId) {
  const adapter = useAdapter()
  const load = useCallback(() => adapter.stats.getOverview(gameId), [adapter, gameId])
  return useResource(load, STATS)
}

export function useMatchStats(matchId: string) {
  const adapter = useAdapter()
  const load = useCallback(() => adapter.stats.getMatchStats(matchId), [adapter, matchId])
  return useResource(load, STATS)
}

export function usePositions(gameId: GameId) {
  const adapter = useAdapter()
  const load = useCallback(() => adapter.stats.getPositions(gameId), [adapter, gameId])
  return useResource(load, STATS)
}

export function useAim(gameId: GameId) {
  const adapter = useAdapter()
  const load = useCallback(() => adapter.stats.getAim(gameId), [adapter, gameId])
  return useResource(load, STATS)
}

export function useFriends(gameId: GameId) {
  const adapter = useAdapter()
  const load = useCallback(() => adapter.stats.getFriends(gameId), [adapter, gameId])
  return useResource(load, STATS)
}
