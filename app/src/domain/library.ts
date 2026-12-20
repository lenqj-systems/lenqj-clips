import { games } from '../config/games'
import type { Demo, Match, Play } from './types'
import { score } from './format'

/** "Inferno 13–7": how a match is named everywhere. */
export function matchTitle(match: Pick<Match, 'gameId' | 'mapId' | 'score'>): string {
  return `${mapName(match.gameId, match.mapId)} ${score(match.score.us, match.score.them)}`
}

export function mapName(gameId: string, mapId: string): string {
  return games.find(gameId)?.maps.find(mapId)?.name ?? mapId
}

export function sourceName(gameId: string, sourceId: string): string {
  return games.find(gameId)?.sources.find(sourceId)?.name ?? sourceId
}

/** The plays of a match, in the order they happened. */
export function playsOf(match: Match, plays: Readonly<Record<string, Play>>): Play[] {
  return match.playIds.flatMap((id) => (plays[id] ? [plays[id]] : []))
}

/** Plays that came in and have not been looked at yet: the count on My plays. */
export function newPlayCount(matches: readonly Match[]): number {
  return matches.reduce((total, match) => total + (match.isNew ? match.playIds.length : 0), 0)
}

/** Demos that still need the server or the player: everything not ready yet. */
export function inProgress(demos: readonly Demo[]): Demo[] {
  return demos.filter((demo) => demo.status.kind !== 'ready')
}
