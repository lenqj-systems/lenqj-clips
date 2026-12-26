import type { Clip, Creator, Library, Montage, Player, ProviderId } from '../../domain/types'
import type { Topic } from '../adapter'
import type { SampleComments } from './comments'

/** One of the player's videos that anyone can watch, with what the community gave it. */
export interface SamplePublicVideo {
  /** A play's id, or a montage's. */
  id: string
  views: number
  rep: number
  /** ISO time it went public. */
  postedAt: string
}

/** One of the player's montages that is out: a match's own, or one they put together in Studio. */
export interface SampleMontage extends Pick<Montage, 'id' | 'picture' | 'durationSec' | 'playIds'> {
  title: string
  gameId: string
  /** The map all of its plays are on. */
  mapId?: string | undefined
}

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
  /** The player's montages that are out, wherever they were made. */
  montages(): SampleMontage[]
  /** The ones put together in Studio, by id: that area keeps them here for the others to find. */
  readonly studioMontages: Map<string, SampleMontage>
  community: {
    creator(id: string): Creator | undefined
    creators(): Creator[]
    clip(id: string): Clip | undefined
    clips(): Clip[]
  }
  /**
   * The player's public videos: the one record that My plays, Sharing and the player's page read,
   * so posting in one place shows in all three. Adding or removing one tells their screens.
   */
  readonly publicVideos: {
    get(id: string): SamplePublicVideo | undefined
    /** Newest first. */
    list(): SamplePublicVideo[]
    add(id: string): void
    remove(id: string): void
  }
  readonly comments: SampleComments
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
