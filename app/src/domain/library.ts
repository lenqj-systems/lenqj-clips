import { art } from '../config/art'
import { games } from '../config/games'
import type { Demo, Match, Picture, Play } from './types'
import { known, score, shortDate } from './format'

/** "Inferno 13–7": how a match is named everywhere. */
export function matchTitle(match: Pick<Match, 'gameId' | 'mapId' | 'score'>): string {
  return `${mapName(match.gameId, match.mapId)} ${score(match.score.us, match.score.them)}`
}

/** A play inside its match: "Round 17" and "AK-47". */
export function roundFacts(play: Pick<Play, 'round' | 'weapon' | 'title'>): string[] {
  return known(`Round ${play.round}`, weaponFact(play))
}

/** The weapon, unless the play is named by it: "3K with the AK-47" does not say it twice. */
export function weaponFact(play: Pick<Play, 'weapon' | 'title'>): string | undefined {
  return play.title.includes(play.weapon) ? undefined : play.weapon
}

/** "FACEIT, 5 Dec": where a match was played and when, one phrase. */
export function whereAndWhen(match: Pick<Match, 'gameId' | 'sourceId' | 'playedOn'>): string {
  return `${sourceName(match.gameId, match.sourceId)}, ${shortDate(match.playedOn)}`
}

/** A match in two facts: "Inferno 13–7" and "FACEIT, 5 Dec". */
export function matchFacts(match: Pick<Match, 'gameId' | 'mapId' | 'score' | 'sourceId' | 'playedOn'>): string[] {
  return [matchTitle(match), whereAndWhen(match)]
}

/** The map's name; one the site does not know yet is named by its id: "old_town" reads "Old town". */
export function mapName(gameId: string, mapId: string): string {
  const known = games.find(gameId)?.maps.find(mapId)?.name
  if (known) return known
  const words = mapId.replaceAll('_', ' ').trim()
  return words.slice(0, 1).toUpperCase() + words.slice(1)
}

/** What stands for a map where the demo has no frame of its own. */
export function mapPicture(gameId: string, mapId: string): Picture {
  return games.find(gameId)?.maps.find(mapId)?.pictures[0] ?? art.blank
}

export function sourceName(gameId: string, sourceId: string): string {
  return games.find(gameId)?.sources.find(sourceId)?.name ?? sourceId
}

/** The plays of a match, in the order they happened. */
export function playsOf<P>(of: { readonly playIds: readonly string[] }, plays: Readonly<Record<string, P>>): P[] {
  return of.playIds.flatMap((id) => plays[id] ?? [])
}

/** Where one play ends and the next begins in a montage, as shares of its length: the marks on its line. */
export function cutPoints(plays: readonly Pick<Play, 'durationSec'>[]): number[] {
  const total = plays.reduce((sum, play) => sum + play.durationSec, 0)
  if (!total) return []
  const ends = plays.slice(0, -1).reduce<number[]>((found, play) => [...found, (found.at(-1) ?? 0) + play.durationSec], [])
  return ends.map((end) => end / total)
}

/** Plays that came in and have not been looked at yet: the count on My plays. */
export function newPlayCount(matches: readonly Match[]): number {
  return matches.reduce((total, match) => total + (match.isNew ? match.playIds.length : 0), 0)
}

/** Demos that still need the server or the player: everything not ready yet. */
export function inProgress(demos: readonly Demo[]): Demo[] {
  return demos.filter((demo) => demo.status.kind !== 'ready')
}
