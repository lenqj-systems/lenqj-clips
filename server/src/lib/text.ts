import { z } from 'zod'

/** One line of plain text a player wrote: marks that hide or reorder what is around them are taken out. */
export function oneLine(longest: number, shortest = 0) {
  return z
    .string()
    .max(4 * longest)
    .transform((text) => text.replace(/[\p{Cc}\p{Zl}\p{Zp}\s]+/gu, ' ').replace(/[\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '').trim())
    .pipe(z.string().min(shortest).max(longest))
}
