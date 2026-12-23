/** The rounds of a match, put into halves. */

export interface Half<R> {
  /** "First half", "Second half", "Overtime". */
  label: string
  won: number
  lost: number
  /** Index of its first round in the match. */
  start: number
  rounds: readonly R[]
}

/** Two halves of so many rounds each, then whatever overtime there was. */
export function byHalf<R extends { won: boolean }>(rounds: readonly R[], perHalf: number): Half<R>[] {
  const parts: [string, number, number][] = [
    ['First half', 0, perHalf],
    ['Second half', perHalf, perHalf * 2],
    ['Overtime', perHalf * 2, rounds.length],
  ]
  return parts.flatMap(([label, start, end]) => {
    const own = rounds.slice(start, end)
    if (own.length === 0) return []
    const won = own.filter((round) => round.won).length
    return [{ label, won, lost: own.length - won, start, rounds: own }]
  })
}
