import type { Creator, DownloadTarget, Picture, VideoFiles } from '../domain/types'

/**
 * What the viewer can do with an item: yours can be downloaded and posted; a community
 * clip's creator followed; a video that is someone else's and not public (a teammate's play) only watched.
 * Areas add their own buttons to each kind through slots (app/slots.ts).
 */
export type ViewerActions =
  | { kind: 'own'; download: DownloadTarget }
  | { kind: 'community'; creator: Creator; clipId: string }
  | { kind: 'watch' }

/** One video in the viewer, whatever it is: a play, a montage, a community clip. */
export interface ViewerItem {
  /** Unique across kinds, and part of the address while it is open: "play:vtg-17". */
  key: string
  title: string
  picture: Picture
  video?: VideoFiles | undefined
  durationSec: number
  /** The broadcast band on the video: who, and what else there is to say, a cell each. */
  band: { name: string; avatar?: Picture | undefined; facts: readonly string[] }
  /** Under the video: where it comes from. */
  facts: readonly string[]
  actions: ViewerActions
}
