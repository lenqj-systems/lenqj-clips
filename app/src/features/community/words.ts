/** How the community's numbers, times and wins read. */
import { games } from '../../config/games'
import { compact, count } from '../../domain/format'
import { mapName } from '../../domain/library'
import type { Win } from '../../domain/social'
import type { Clip, GameId, PlayKindId } from '../../domain/types'

const MINUTE = 60_000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR

/** A clip's map, or nothing when its picture shows no map we can name. */
export function place(clip: Pick<Clip, 'gameId' | 'mapId'>): string | undefined {
  return clip.mapId ? mapName(clip.gameId, clip.mapId) : undefined
}

/** "61.2K +rep · Nuke": a clip's +rep and then its map. */
export function repLine(clip: Clip): string {
  return [`${compact(clip.rep)} +rep`, place(clip)].filter(Boolean).join(' · ')
}

/** "880K views · 24.8K +rep": a video on a public page. */
export function viewsAndRep(clip: Clip): string {
  return `${compact(clip.views)} views · ${compact(clip.rep)} +rep`
}

/** "kr4ken · Nuke": who made a ranked clip and where. */
export function byLine(clip: Clip): string {
  return [clip.creator.name, place(clip)].filter(Boolean).join(' · ')
}

/** A comment's age, short: "Now", "2 min", "1 h", "1 d", "2 w". */
export function shortAgo(iso: string, now: number): string {
  const elapsed = Math.max(0, now - Date.parse(iso))
  if (elapsed < MINUTE) return 'Now'
  if (elapsed < HOUR) return `${Math.floor(elapsed / MINUTE)} min`
  if (elapsed < DAY) return `${Math.floor(elapsed / HOUR)} h`
  if (elapsed < 7 * DAY) return `${Math.floor(elapsed / DAY)} d`
  return `${Math.floor(elapsed / (7 * DAY))} w`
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

/** "268K followers · 6 clips · 1 video": who they are in one line; counts at zero are left out. */
export function personLine(followerCount: number, counts: readonly (readonly [number, string])[]): string {
  return [followers(followerCount), ...counts.flatMap(([n, noun]) => (n ? [count(n, noun)] : []))].join(' · ')
}

/** "8 comments", "1 comment", "No comments yet." */
export function commentCount(n: number): string {
  return n ? count(n, 'comment') : 'No comments yet.'
}

/** "268K followers". */
export function followers(n: number): string {
  return `${compact(n)} ${n === 1 ? 'follower' : 'followers'}`
}
