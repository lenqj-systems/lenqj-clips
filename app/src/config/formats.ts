import type { FormatId } from '../domain/types'
import { createRegistry } from './registry'

export interface FormatDefinition {
  id: FormatId
  /** What the menu shows: "16:9". */
  label: string
  /** Where it fits, in the menu's second column. */
  use: string
  /** Width over height. */
  aspect: number
}

/** The shapes a video can be downloaded in. */
export const formats = createRegistry<FormatDefinition>('format', [
  { id: 'wide', label: '16:9', use: 'YouTube', aspect: 16 / 9 },
  { id: 'tall', label: '9:16', use: 'TikTok, Shorts, Reels', aspect: 9 / 16 },
])

/** Download lists the shape that fits the screen first: 9:16 on a phone, 16:9 on a computer. */
export function formatsFirstFor(portrait: boolean): readonly FormatDefinition[] {
  return [...formats.list()].sort((a, b) => (portrait ? a.aspect - b.aspect : b.aspect - a.aspect))
}
