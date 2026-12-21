import type { Drafts, Edit, Loadout, MakeResult, MatchKills, StudioVideo, VideoRef, VideoSettings } from '../../domain/studio'
import type { DownloadResult, FormatId } from '../../domain/types'

/**
 * Studio: edits, the montage the player builds, kills picked from a match, and the look of any
 * video. Changes are told on the 'studio' topic; what a video costs is the plan's ('plan').
 */
export interface StudioData {
  /** The edits, each filled with the player's plays. */
  getEdits(): Promise<Edit[]>
  /** Puts another play of the same kind in one spot of an edit. */
  swapEditPlay(editId: string, slot: number): Promise<void>

  /** What is picked for the Studio montage and for cuts from matches. */
  getDrafts(): Promise<Drafts>
  setMix(playIds: readonly string[], music: string): Promise<void>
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
