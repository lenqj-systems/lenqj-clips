/** How numbers, times and sizes read in the interface. Sentence case, tabular figures, no jargon. */

const compactFormat = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 })
const dayMonth = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' })
const calendarDay = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' })
const NO_BREAK = '\u00a0'

/** 101 → "1:41". */
export function duration(seconds: number): string {
  const s = Math.max(0, Math.round(seconds))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

/** 2_400_000 → "2.4M", 988_000 → "988K". */
export function compact(value: number): string {
  return compactFormat.format(value)
}

/** "1 view", "2.4M views". */
export function views(n: number): string {
  return `${compact(n)} ${n === 1 ? 'view' : 'views'}`
}

/** 61_234 → "61.2K +rep". */
export function rep(n: number): string {
  return `${compact(n)} +rep`
}

/** "1 follower", "268K followers". */
export function followers(n: number): string {
  return `${compact(n)} ${n === 1 ? 'follower' : 'followers'}`
}

/** "2026-12-05" → "5 Dec", never split over two lines. A full ISO time gives the day it was in the player's own time zone. */
export function shortDate(iso: string): string {
  return (iso.length > 10 ? dayMonth : calendarDay).format(new Date(iso)).replace(' ', NO_BREAK)
}

/** 182_000_000 → "182 MB". */
export function fileSize(bytes: number): string {
  if (bytes >= 1_000_000_000) return `${(bytes / 1_000_000_000).toFixed(1)} GB`
  if (bytes >= 1_000_000) return `${Math.round(bytes / 1_000_000)} MB`
  return `${Math.max(1, Math.round(bytes / 1_000))} KB`
}

/** "18 min ago", "2 h ago", "Yesterday", "3 days ago", "2 weeks ago", "1 month ago". */
export function ago(iso: string, now: number = Date.now()): string {
  const minutes = Math.max(0, Math.floor((now - new Date(iso).getTime()) / 60_000))
  if (minutes < 1) return 'Just now'
  if (minutes < 60) return `${minutes} min ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours} h ago`
  const days = Math.floor(hours / 24)
  if (days === 1) return 'Yesterday'
  if (days < 7) return `${days} days ago`
  if (days < 28) {
    const weeks = Math.floor(days / 7)
    return weeks === 1 ? '1 week ago' : `${weeks} weeks ago`
  }
  const months = Math.max(1, Math.floor(days / 30))
  return months === 1 ? '1 month ago' : `${months} months ago`
}

/** "Posted 2 days ago", "Posted yesterday". */
export function postedAgo(iso: string, now: number): string {
  const when = ago(iso, now)
  return `Posted ${when.charAt(0).toLowerCase()}${when.slice(1)}`
}

/** A comment's age, short: "Now", "2 min", "1 h", "1 d", "2 w". */
export function shortAgo(iso: string, now: number): string {
  const minutes = Math.max(0, Math.floor((now - Date.parse(iso)) / 60_000))
  if (minutes < 1) return 'Now'
  if (minutes < 60) return `${minutes} min`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours} h`
  const days = Math.floor(hours / 24)
  return days < 7 ? `${days} d` : `${Math.floor(days / 7)} w`
}

/** One thing said about something: "Nuke"; or a number and its unit, the number drawn strong: ['268K', 'followers']. */
export type Fact = string | readonly [value: string, unit: string]

/** known('Round 17', play.weapon) → the facts there are; what is missing takes no place. */
export function known<T extends Fact>(...facts: readonly (T | false | '' | undefined)[]): T[] {
  return facts.filter((fact): fact is T => Boolean(fact))
}

/** The same facts said aloud, for a label nobody sees: "Round 17, AK-47". */
export function said(facts: readonly Fact[]): string {
  return facts.map((fact) => (typeof fact === 'string' ? fact : fact.join(' '))).join(', ')
}

/** count(1, 'play') → "1 play"; count(7, 'play') → "7 plays". */
export function count(n: number, one: string, many = `${one}s`): string {
  return `${n} ${n === 1 ? one : many}`
}

/** amount(268_000, 'follower') → ['268K', 'followers']: a number apart from its unit, for a line of figures. */
export function amount(n: number, one: string, many = `${one}s`): Fact {
  return [compact(n), n === 1 ? one : many]
}

/** 13, 7 → "13–7", with an en dash. */
export function score(us: number, them: number): string {
  return `${us}–${them}`
}

const listFormat = new Intl.ListFormat('en', { style: 'long', type: 'conjunction' })

/** "Steam and FACEIT", "A, B, and C". */
export function list(items: readonly string[]): string {
  return listFormat.format(items)
}
