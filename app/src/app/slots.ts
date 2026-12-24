import type { ComponentType } from 'react'
import type { Creator, DownloadTarget, Match, Play, Player } from '../domain/types'
import type { ViewerItem } from '../viewer/types'

/**
 * Places in shared screens where an area of the site adds its own part, by naming a component
 * in its entry of the page list (features.ts). The shared screen never imports the area.
 */
export interface SlotProps {
  /** Under a demo's plays in My plays: the others who were in it, and their plays. */
  matchSection: { match: Match; plays: Readonly<Record<string, Play>>; player: Player }
  /** Beside Download under the player's own video in the viewer: Edit video, Share. */
  videoActions: { item: ViewerItem; target: DownloadTarget }
  /** Beside Follow under a community clip in the viewer: +rep, comments. */
  clipActions: { item: ViewerItem; creator: Creator }
  /** Under a video the player may only watch (a teammate's play): what they can do instead, such as send the link. */
  watchActions: { item: ViewerItem }
}

export type SlotName = keyof SlotProps

export type FeatureSlots = { [K in SlotName]?: ComponentType<SlotProps[K]> }
