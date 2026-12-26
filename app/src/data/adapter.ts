import type { ConnectionsData } from './areas/connections'
import type { PlanData } from './areas/plan'
import type { SharingData } from './areas/sharing'
import type { SocialData } from './areas/social'
import type { StatsData } from './areas/stats'
import type { StudioData } from './areas/studio'
import type { TeamData } from './areas/team'
import type { TeammatesData } from './areas/teammates'
import type {
  CommunityFeed,
  Demo,
  DownloadResult,
  DownloadTarget,
  FormatId,
  Library,
  ProviderId,
  Session,
  Showcase,
  TrendingPeriod,
} from '../domain/types'

/** What can change on the server and should refresh the screens that show it. */
export type Topic =
  | 'session'
  | 'community'
  | 'library'
  | 'demos'
  | 'stats'
  | 'team'
  | 'studio'
  /** What is picked in Studio and not made yet. */
  | 'drafts'
  | 'plan'
  | 'connections'
  | 'sharing'
  | 'social'

/** The core every screen shares: who is signed in, the community feed, the player's demos and plays. */
export interface CoreData {
  /** Calls `listener` whenever data under `topic` changes; returns the way to stop. */
  subscribe(topic: Topic, listener: () => void): () => void

  getSession(): Promise<Session | null>
  /**
   * Signs in with a provider. Where that happens on the provider's own page, the site is left behind and
   * opens again at `returnTo`; otherwise this answers with the session and the player stays.
   */
  signIn(provider: ProviderId, returnTo: string): Promise<Session>
  signOut(): Promise<void>

  /** One player's posted demo, as proof on the homepage; undefined while nobody posted one. */
  getShowcase(): Promise<Showcase | undefined>
  getCommunity(period: TrendingPeriod): Promise<CommunityFeed>
  setFollowing(creatorId: string, following: boolean): Promise<void>

  getLibrary(): Promise<Library>
  /** The player saw the plays of a match: it stops counting as new. */
  markSeen(matchId: string): Promise<void>
  requestDownload(target: DownloadTarget, format: FormatId): Promise<DownloadResult>
  /** Someone started watching a video: once it is public, that is a view. */
  countView(videoId: string): Promise<void>

  /** Demos on their way: uploading, being read, or refused. */
  getDemos(): Promise<readonly Demo[]>
  uploadDemo(file: File): Promise<Demo>
  /** Stops an upload, or takes a demo that waits its turn out of the line. */
  cancelDemo(id: string): Promise<void>
  /** Takes a demo that came to nothing off the list. */
  removeDemo(id: string): Promise<void>
  /** Sends a demo our side failed on back to be read. */
  retryDemo(id: string): Promise<void>
}

/**
 * Everything the screens ask of the platform. The app talks only to this interface: the sample
 * adapter (data/sample) answers from memory, the server's (data/http) over the network, and no screen
 * knows which one it has. Each area of the site keeps its own part under its name, defined in
 * data/areas/, so an area grows without touching the others.
 */
export interface DataAdapter extends CoreData {
  readonly stats: StatsData
  readonly teammates: TeammatesData
  readonly team: TeamData
  readonly studio: StudioData
  readonly plan: PlanData
  readonly connections: ConnectionsData
  readonly sharing: SharingData
  readonly social: SocialData
}
