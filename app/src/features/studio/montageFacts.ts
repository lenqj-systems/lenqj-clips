import { count, duration } from '../../domain/format'
import type { Play } from '../../domain/types'

/** How many plays, and how long they run. */
export function montageFacts(picked: readonly Play[]): string[] {
  return [count(picked.length, 'play'), duration(picked.reduce((sum, play) => sum + play.durationSec, 0))]
}
