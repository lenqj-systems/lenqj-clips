import { count, score } from './format.ts'
import type { Score } from './types'

/** How a match ended for the player's side. */
export type Outcome = 'win' | 'loss' | 'draw'

export const OUTCOMES: Readonly<Record<Outcome, string>> = { win: 'Win', loss: 'Loss', draw: 'Draw' }

export function outcomeOf({ us, them }: Score): Outcome {
  if (us === them) return 'draw'
  return us > them ? 'win' : 'loss'
}

/** How many matches ended which way. */
export interface MatchRecord {
  won: number
  lost: number
  drawn: number
}

export function recordOf(scores: readonly Score[]): MatchRecord {
  const ended = scores.map(outcomeOf)
  const times = (which: Outcome) => ended.filter((one) => one === which).length
  return { won: times('win'), lost: times('loss'), drawn: times('draw') }
}

/** "11–5", "3–1, 1 draw", or "1 draw" when nothing was decided. */
export function recordText({ won, lost, drawn }: MatchRecord): string {
  const draws = drawn > 0 ? count(drawn, 'draw') : undefined
  if (won + lost === 0 && draws) return draws
  return draws ? `${score(won, lost)}, ${draws}` : score(won, lost)
}

/** The same where there is no room for both: "3–1", or "1 draw". */
export function shortRecord(record: MatchRecord): string {
  return recordText(record.won + record.lost > 0 ? { ...record, drawn: 0 } : record)
}
