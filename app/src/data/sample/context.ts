import type { Clip, Creator, Library, Player, ProviderId } from '../../domain/types'
import type { Topic } from '../adapter'

/**
 * What every area of the sample adapter shares: the signed-in player, the core data, and the way
 * to tell screens that something changed. An area reads the core through this and never reaches
 * into another area's state.
 */
export interface SampleContext {
  /** Tells the screens listening to these topics to load again. */
  emit(...topics: Topic[]): void
  isSignedIn(): boolean
  /** The sample player, signed in or not. */
  readonly player: Player
  /** The player's matches and plays as they are now. */
  library(): Library
  community: {
    creator(id: string): Creator | undefined
    creators(): Creator[]
    clip(id: string): Clip | undefined
    clips(): Clip[]
  }
  /** The accounts the player's matches come in from; the session reads this. */
  readonly linked: Set<ProviderId>
  /** When the sample started, for times like "18 min ago". */
  readonly startedAt: number
  /** Milliseconds between two steps of the pretend server. */
  readonly tickMs: number
  /** True when every pretend job holds still (screenshots, tests). */
  readonly paused: boolean
  /** Runs `stop` when the adapter is disposed: for an area's own timers. */
  onDispose(stop: () => void): void
}
