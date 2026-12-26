import { count, duration } from '../../domain/format'
import { montageLength } from '../../domain/studio'
import type { Play } from '../../domain/types'

/** How many plays, and how long the montage comes out. */
export function montageFacts(picked: readonly Play[]): string[] {
  return [count(picked.length, 'play'), duration(montageLength(picked.map((play) => play.durationSec)))]
}
