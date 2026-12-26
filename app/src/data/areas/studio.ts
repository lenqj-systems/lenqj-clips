import type { Drafts, Edit, Loadout, MakeResult, MatchKills, Mix, OwnMontage, StudioVideo, VideoRef, VideoSettings } from '../../domain/studio'
import type { DownloadResult, FormatId } from '../../domain/types'

/**
 * Studio: the montages the player puts together, edits, kills picked from a match, and the look of any
 * video. Changes are told on the 'studio' topic, picks on 'drafts'; what a video costs is the plan's ('plan').
 */
export interface StudioData {
  /** The montages the player put together, the newest first. */
  getMontages(): Promise<readonly OwnMontage[]>
  /** Joins plays into one video, in this order. Without a title it gets one from its plays. */
  makeMontage(playIds: readonly string[], title?: string): Promise<OwnMontage>
  /** Sends a montage our side failed on back to be made. */
  retryMontage(id: string): Promise<void>
  /** Deletes a montage, or stops it while it is being made. Its plays stay. */
  removeMontage(id: string): Promise<void>

  /** The edits, each filled with the player's plays. */
  getEdits(): Promise<Edit[]>
  /** Puts another play of the same kind in one spot of an edit. */
  swapEditPlay(editId: string, slot: number): Promise<void>

  /** What is picked for the next montage and for cuts from matches. */
  getDrafts(): Promise<Drafts>
  setMix(mix: Mix): Promise<void>
  /** Every kill of a match, round by round, for picking a cut. Undefined for a match that is not the player's. */
  getMatchKills(matchId: string): Promise<MatchKills | undefined>
  setCut(matchId: string, killIds: readonly string[], music: string): Promise<void>

  /** One video, its look and where making it is. Undefined when it has nothing in it yet. */
  getVideo(ref: VideoRef): Promise<StudioVideo | undefined>
  /** Keeps the look; with `everyVideo`, new plays and montages get it too. */
  saveVideo(ref: VideoRef, settings: VideoSettings, everyVideo: boolean): Promise<void>
  /** Starts making the video. A new video takes one of the month's videos; making one again is free. */
  makeVideo(ref: VideoRef): Promise<MakeResult>
  cancelVideo(ref: VideoRef): Promise<void>
  /** Keeps a video to be made when the month's videos come back, or takes it back. */
  setMakeLater(ref: VideoRef, later: boolean): Promise<void>
  requestVideoDownload(ref: VideoRef, format: FormatId): Promise<DownloadResult>

  /** The skins videos show when Skins is set to My loadout. */
  getLoadout(): Promise<Loadout>
  /** Picks a skin for one slot; undefined puts the game's own back. */
  setLoadoutSkin(slotId: string, skin: string | undefined): Promise<void>
  resetLoadout(): Promise<void>
}
