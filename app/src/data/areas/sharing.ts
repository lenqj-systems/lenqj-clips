import type { PlatformId, PublicVideoPage, SharingSettings, VideoShare } from '../../domain/sharing'
import type { DownloadTarget } from '../../domain/types'

/**
 * Sharing: taking a video off the platform: links, the story card, posting to other sites, and a
 * video's public page. Screens reach it as `adapter.sharing`; changes are announced under 'sharing'.
 */
export interface SharingData {
  /** The player's page, the sites they post to on their own, and what was posted there. Signed in only. */
  getSettings(): Promise<SharingSettings>
  /** What the player's page shows beside the posted plays: 'stats', 'trust'. */
  setPageShows(part: 'stats' | 'trust', shown: boolean): Promise<void>
  /** Signs in to a site to post there; resolves once it is linked. */
  linkPlatform(platform: PlatformId): Promise<void>
  unlinkPlatform(platform: PlatformId): Promise<void>
  /** Turns one of the automatic posts (destinations' autoPosts) on or off for a linked site. */
  setAutoPost(platform: PlatformId, post: string, on: boolean): Promise<void>
  /** Sends a post that failed again. */
  retryPost(postId: string): Promise<void>

  /** Where one of the player's videos stands on each site. */
  getShare(target: DownloadTarget): Promise<VideoShare>
  /** Posts one of the player's videos to a linked site; its progress arrives under 'sharing'. */
  postTo(platform: PlatformId, target: DownloadTarget): Promise<void>
  /**
   * Makes the video public, as posting it to the community does: its link opens, and it shows on
   * the player's page and in Community. A player's video is either private or public, never half.
   */
  publish(target: DownloadTarget): Promise<void>
  /** Makes the video private again: its link stops opening, and it leaves the player's page and Community. */
  unpublish(target: DownloadTarget): Promise<void>
  /** The video as a 9:16 story with the player's name and link on it, to download. */
  requestStory(target: DownloadTarget): Promise<{ kind: 'ready'; url: string } | { kind: 'sample' }>

  /** A video's public page by the end of its link, for anyone; undefined when it is not public. */
  getPublicVideo(id: string): Promise<PublicVideoPage | undefined>
  /** Gives the signed-in player's +rep to someone else's public video, or takes it back. */
  setRep(id: string, given: boolean): Promise<void>
}
