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
export type Topic = 'session' | 'community' | 'library' | 'demos'

/**
 * Everything the screens ask of the platform. The app talks only to this interface: the sample
 * adapter answers from memory today, and a server adapter (HTTP plus server-sent events for
 * processing) replaces it without touching a screen.
 */
export interface DataAdapter {
  /** Calls `listener` whenever data under `topic` changes; returns the way to stop. */
  subscribe(topic: Topic, listener: () => void): () => void

  getSession(): Promise<Session | null>
  signIn(provider: ProviderId): Promise<Session>
  signOut(): Promise<void>

  getShowcase(): Promise<Showcase>
  getCommunity(period: TrendingPeriod): Promise<CommunityFeed>
  setFollowing(creatorId: string, following: boolean): Promise<void>

  getLibrary(): Promise<Library>
  /** The player saw the plays of a match: it stops counting as new. */
  markSeen(matchId: string): Promise<void>
  setMontagePosted(montageId: string, posted: boolean): Promise<void>
  requestDownload(target: DownloadTarget, format: FormatId): Promise<DownloadResult>

  /** Demos on their way: uploading, being read, or refused. */
  getDemos(): Promise<readonly Demo[]>
  uploadDemo(file: File): Promise<Demo>
  /** Stops an upload. */
  cancelDemo(id: string): Promise<void>
  /** Takes a refused demo off the list. */
  removeDemo(id: string): Promise<void>
}
