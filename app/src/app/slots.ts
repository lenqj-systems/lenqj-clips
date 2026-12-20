import type { ComponentType } from 'react'
import type { DownloadTarget, Match, Play, Player } from '../domain/types'
import type { ViewerItem } from '../viewer/types'

/**
 * Places in shared screens where an area of the site adds its own part, by naming a component
 * in its entry of the page list (features.ts). The shared screen never imports the area.
 */
export interface SlotProps {
  /** Under a demo's plays in My plays: the player's team and their plays. */
  matchSection: { match: Match; plays: Readonly<Record<string, Play>>; player: Player }
  /** Beside Download under the player's own video in the viewer: Edit video, Share. */
  videoActions: { item: ViewerItem; target: DownloadTarget }
}

export type SlotName = keyof SlotProps

export type FeatureSlots = { [K in SlotName]?: ComponentType<SlotProps[K]> }
