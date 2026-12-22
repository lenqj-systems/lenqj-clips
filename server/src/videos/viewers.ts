import { dayOf, type Clock } from '../lib/clock.ts'
import { newSecret, sha256 } from '../lib/ids.ts'
import type { Store } from '../store/database.ts'

/**
 * Tells viewers apart for a day, to count each once, without keeping who they are: a hash with a secret that
 * changes every day and is then thrown away. No cookie is set for it.
 */
export class Viewers {
  readonly #db: Store
  readonly #clock: Clock

  constructor(db: Store, clock: Clock) {
    this.#db = db
    this.#clock = clock
  }

  hash(who: string): string {
    const day = this.#today()
    this.#db.prepare('INSERT OR IGNORE INTO view_salts (day, salt) VALUES (?, ?)').run(day, newSecret())
    const salt = this.#db.prepare<[string], { salt: string }>('SELECT salt FROM view_salts WHERE day = ?').get(day)?.salt ?? ''
    return sha256(`${salt} ${who}`)
  }

  /** Forgets yesterday's viewers. */
  sweep(): void {
    const today = this.#today()
    this.#db.prepare('DELETE FROM viewers WHERE day < ?').run(today)
    this.#db.prepare('DELETE FROM view_salts WHERE day < ?').run(today)
  }

  #today(): string {
    return dayOf(this.#clock().toISOString())
  }
}
