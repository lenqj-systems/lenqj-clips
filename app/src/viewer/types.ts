import type { Creator, DownloadTarget, Picture, VideoFiles } from '../domain/types'

/**
 * What the viewer can do with an item: yours can be downloaded (and a montage posted); a community
 * clip's creator followed; a video that is someone else's and not public (a teammate's play) only watched.
 * Areas add their own buttons to each kind through slots (app/slots.ts).
 */
export type ViewerActions =
  | { kind: 'own'; download: DownloadTarget; montage?: { id: string; posted: boolean } }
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
  /** The broadcast band on the video. */
  band: { name: string; avatar?: Picture | undefined; meta: string }
  /** The line under the video: where it comes from. */
  line: string
  actions: ViewerActions
}
