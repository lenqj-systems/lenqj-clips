import type { BrandText } from '../../domain/plan'

/** The intro's line: team and rating, as the player has them switched on. */
export function introLines(text: BrandText, show: { team: boolean; rating: boolean }): string[] {
  return [show.team ? text.team : undefined, show.rating && text.rating ? `${text.rating} rating` : undefined].filter((l): l is string => Boolean(l))
}

/** The outro's line: the player's page and the match's score. */
export function outroLines(text: BrandText, show: { page: boolean; score: boolean }): string[] {
  return [show.page ? text.page : undefined, show.score ? text.score : undefined].filter((l): l is string => Boolean(l))
}
