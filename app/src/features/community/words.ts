/** How the community's numbers, times and wins read. */
import { games } from '../../config/games'
import { known, rep, views } from '../../domain/format'
import type { Win } from '../../domain/social'
import type { Clip, GameId, PlayKindId } from '../../domain/types'
import { place } from '../../viewer/items'

const HOUR = 60 * 60_000
const DAY = 24 * HOUR

/** "61.2K +rep" and "Nuke": what a clip got, and its map. */
export function repFacts(clip: Clip): string[] {
  return known(rep(clip.rep), place(clip))
}

/** "61.2K +rep" on its own, for a row of cards. */
export function clipRep(clip: Clip): string {
  return rep(clip.rep)
}

/** "880K views" and "24.8K +rep": a video on a public page. */
export function viewsAndRep(clip: Clip): string[] {
  return [views(clip.views), rep(clip.rep)]
}

/** "3 days left", "1 day left", "5 h left", "Ends soon". */
export function timeLeft(endsAt: string, now: number): string {
  const left = Date.parse(endsAt) - now
  if (left >= 2 * DAY) return `${Math.floor(left / DAY)} days left`
  if (left >= DAY) return '1 day left'
  if (left >= HOUR) return `${Math.floor(left / HOUR)} h left`
  return 'Ends soon'
}

export function kindLabel(gameId: GameId, kind: PlayKindId): string {
  return games.find(gameId)?.playKinds.find(kind)?.label ?? kind
}

/** "Aces", "Clutches", "AWP": a kind of play as a filter names it. */
export function kindPlural(gameId: GameId, kind: PlayKindId): string {
  return games.find(gameId)?.playKinds.find(kind)?.plural ?? kind
}

/** "Clutch of the week ×3", "Won Knife only". */
export function winLabel(win: Win): string {
  const times = win.times > 1 ? ` ×${win.times}` : ''
  return win.kind === 'week' ? `${kindLabel(win.gameId, win.playKind)} of the week${times}` : `Won ${win.title}${times}`
}
