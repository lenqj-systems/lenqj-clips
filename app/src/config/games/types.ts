import type { GameId, MapId, MatchStats, Picture, PlayKindId, SourceId } from '../../domain/types'
import type { Registry } from '../registry'

/** An area of a map's plan, on a 100 x 100 grid in radar orientation. */
export interface MapZone {
  id: string
  name: string
  x: number
  y: number
  w: number
  h: number
}

export interface MapDefinition {
  id: MapId
  name: string
  /** Frames that stand for the map where a demo has none of its own yet. Empty for a map we have no picture of. */
  pictures: readonly Picture[]
  /** Places on the map, for the titles of the sample plays: "in banana", "on B site". */
  spots: readonly string[]
  /**
   * The map drawn as areas, for where kills happened (stats, picking kills). A map without one
   * shows its areas as a list instead.
   */
  plan?: readonly MapZone[]
}

export interface PlayKindDefinition {
  id: PlayKindId
  /** One play: "Ace". */
  label: string
  /** The filter chip: "Aces". */
  plural: string
}

export interface SourceDefinition {
  id: SourceId
  name: string
}

/** A number shown for a match, read from what its demo carries. */
export interface StatDefinition {
  id: string
  label: string
  /** The value as shown, or undefined when the demo does not carry it (the stat is then left out). */
  read(stats: MatchStats): string | undefined
}

export interface GameDefinition {
  id: GameId
  name: string
  /** How the interface names it in a sentence: "Drop a CS2 demo here". */
  shortName: string
  demoFiles: {
    /** File name endings the game's demos come in, lower case. */
    extensions: readonly string[]
    /** Where players get them, under the drop zone. */
    hint: string
  }
  roundsPerHalf: number
  maps: Registry<MapDefinition>
  playKinds: Registry<PlayKindDefinition>
  sources: Registry<SourceDefinition>
  /** What makes a play, for a match that has none. It follows another sentence, so it ends with a period. */
  playRule: string
  /** The numbers shown under a match's montage, in order. */
  matchStats: readonly StatDefinition[]
}
