import type { Creator, DownloadTarget, Picture } from '../domain/types'

/** What the viewer can do with an item: yours can be downloaded (and a montage posted); someone else's creator followed. */
export type ViewerActions =
  | { kind: 'own'; download: DownloadTarget; montage?: { id: string; posted: boolean } }
  | { kind: 'community'; creator: Creator }

/** One video in the viewer, whatever it is: a play, a montage, a community clip. */
export interface ViewerItem {
  /** Unique across kinds, and part of the address while it is open: "play:vtg-17". */
  key: string
  title: string
  picture: Picture
  durationSec: number
  /** The broadcast band on the video. */
  band: { name: string; avatar?: Picture | undefined; meta: string }
  /** The line under the video: where it comes from. */
  line: string
  actions: ViewerActions
}
