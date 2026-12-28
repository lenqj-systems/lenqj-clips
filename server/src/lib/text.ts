import { z } from 'zod'

/** One line of plain text a player wrote: marks that hide or reorder what is around them are taken out. */
export function oneLine(longest: number, shortest = 0) {
  return z
    .string()
    .max(4 * longest)
    .transform((text) => text.replace(/[\p{Cc}\p{Zl}\p{Zp}\s]+/gu, ' ').replace(/[\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '').trim())
    .pipe(z.string().min(shortest).max(longest))
}

/** Two players can go by the same name: the second is "mihu (2)", so that a page can tell them apart. */
export function distinct(names: readonly string[], others: readonly string[] = []): string[] {
  const taken = new Set(others)
  return names.map((name) => {
    let shown = name
    for (let n = 2; taken.has(shown); n += 1) shown = `${name} (${n})`
    taken.add(shown)
    return shown
  })
}
