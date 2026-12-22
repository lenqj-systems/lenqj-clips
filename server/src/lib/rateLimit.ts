import type { Clock } from './clock.ts'
import { Refusal } from './refusal.ts'

/** Stops one player or address from doing something more than `limit` times in `windowMs`. Kept in memory: it guards, it does not count. */
export class RateLimit {
  readonly #uses = new Map<string, { count: number; until: number }>()
  readonly #clock: Clock
  readonly #limit: number
  readonly #windowMs: number

  constructor(clock: Clock, limit: number, windowMs: number) {
    this.#clock = clock
    this.#limit = limit
    this.#windowMs = windowMs
  }

  check(who: string): void {
    const now = this.#clock().getTime()
    const seen = this.#uses.get(who)
    if (!seen || seen.until <= now) {
      if (this.#uses.size > 10_000) this.#forget(now)
      this.#uses.set(who, { count: 1, until: now + this.#windowMs })
      return
    }
    seen.count += 1
    if (seen.count > this.#limit) throw new Refusal(429, 'too-fast', { retryAfterSec: Math.ceil((seen.until - now) / 1000) })
  }

  #forget(now: number): void {
    for (const [who, seen] of this.#uses) if (seen.until <= now) this.#uses.delete(who)
  }
}
