import type { Score } from './types'

/** How a match ended for the player's side. */
export type Outcome = 'win' | 'loss' | 'draw'

export const OUTCOMES: Readonly<Record<Outcome, string>> = { win: 'Win', loss: 'Loss', draw: 'Draw' }

export function outcomeOf({ us, them }: Score): Outcome {
  if (us === them) return 'draw'
  return us > them ? 'win' : 'loss'
}

/** How many of these matches were won and how many lost. A draw is neither. */
export function recordOf(scores: readonly Score[]): { won: number; lost: number } {
  const ended = scores.map(outcomeOf)
  return { won: ended.filter((one) => one === 'win').length, lost: ended.filter((one) => one === 'loss').length }
}
