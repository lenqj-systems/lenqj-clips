import type { Buy, GameId, MapId, PlayKindId, SourceId } from '../contract.ts'
import type { PlayFacts } from './facts.ts'

/** How a play is shown. */
export interface PlayWords {
  /** The card's tag: "Ace", "1v3", "4K". */
  tag: string
  title: string
  /** The weapon behind most of its kills. */
  weapon: string
  /** The kinds it counts under, for the filters (the site's play kinds). */
  kinds: PlayKindId[]
  /** How good it is, to pick the best of a match. */
  weight: number
}

/** What the server needs to know about a game. A new game is a file like cs2.ts, registered in index.ts. */
export interface GameRules {
  id: GameId
  /** File name endings its demos come in, lower case, the packed ones included. */
  demoEndings: readonly string[]
  /** Whether an unpacked file that starts with these bytes is one of its demos. */
  isDemo(head: Buffer): boolean
  /** The site's id for a map the game calls `name`. */
  mapId(name: string): MapId
  /** What players call that map, by the site's id: "Dust II". */
  mapName(id: MapId): string
  /** Where it was played, from who ran the server and the game mode. */
  sourceId(source: string, mode: string): SourceId
  weaponName(name: string): string
  /** What a side bought for a round, from the demo parser's word for it. */
  buy(word: string): Buy | undefined
  /** Whether a team gave itself this name; otherwise it is only what the server calls that side. */
  isTeamName(name: string): boolean
  describe(play: PlayFacts): PlayWords
}
