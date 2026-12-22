/** Where the time comes from, so a test can set it. */
export type Clock = () => Date

export const SECOND = 1000
export const MINUTE = 60 * SECOND
export const HOUR = 60 * MINUTE
export const DAY = 24 * HOUR

/** An ISO time `ms` before (or, negative, after) now. ISO times in UTC sort as text, which is how they are stored. */
export function before(clock: Clock, ms: number): string {
  return new Date(clock().getTime() - ms).toISOString()
}

/** The UTC day a time falls in: "2026-12-22". */
export function dayOf(iso: string): string {
  return iso.slice(0, 10)
}

/** The Monday, 00:00 UTC, that starts the week this time falls in. */
export function weekStart(at: Date): Date {
  const day = Date.UTC(at.getUTCFullYear(), at.getUTCMonth(), at.getUTCDate())
  const sinceMonday = (at.getUTCDay() + 6) % 7
  return new Date(day - sinceMonday * DAY)
}
