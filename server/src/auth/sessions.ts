import { before, DAY, type Clock } from '../lib/clock.ts'
import { newSecret, sha256 } from '../lib/ids.ts'
import type { PlayerRow } from '../players/players.ts'
import type { Store } from '../store/database.ts'

export const SESSION_LASTS_MS = 30 * DAY

/** Who is signed in. The browser holds a secret; the database only its hash. */
export class Sessions {
  readonly #db: Store
  readonly #clock: Clock

  constructor(db: Store, clock: Clock) {
    this.#db = db
    this.#clock = clock
  }

  /** Signs a player in and gives the secret for their cookie. */
  start(playerId: string): string {
    const secret = newSecret()
    this.#db.prepare('INSERT INTO sessions (secret_hash, player_id, expires_at) VALUES (?, ?, ?)').run(sha256(secret), playerId, this.#end())
    return secret
  }

  /** The player behind a cookie. `renewed` is true once a day: the session then lasts another 30 days. */
  find(secret: string): { player: PlayerRow; renewed: boolean } | undefined {
    const hash = sha256(secret)
    const found = this.#db
      .prepare<[string, string], PlayerRow & { expires_at: string }>(
        'SELECT p.*, s.expires_at FROM sessions s JOIN players p ON p.id = s.player_id WHERE s.secret_hash = ? AND s.expires_at > ?',
      )
      .get(hash, this.#clock().toISOString())
    if (!found) return undefined
    const { expires_at, ...player } = found
    const renewed = expires_at < before(this.#clock, DAY - SESSION_LASTS_MS)
    if (renewed) this.#db.prepare('UPDATE sessions SET expires_at = ? WHERE secret_hash = ?').run(this.#end(), hash)
    return { player, renewed }
  }

  end(secret: string): void {
    this.#db.prepare('DELETE FROM sessions WHERE secret_hash = ?').run(sha256(secret))
  }

  /** Whether this answer from Steam is used for the first time. */
  useAnswer(nonce: string): boolean {
    return this.#db.prepare('INSERT OR IGNORE INTO used_answers (nonce, used_at) VALUES (?, ?)').run(nonce, this.#clock().toISOString()).changes === 1
  }

  /** Clears what has expired. */
  sweep(): void {
    this.#db.prepare('DELETE FROM sessions WHERE expires_at <= ?').run(this.#clock().toISOString())
    this.#db.prepare('DELETE FROM used_answers WHERE used_at <= ?').run(before(this.#clock, DAY))
  }

  #end(): string {
    return before(this.#clock, -SESSION_LASTS_MS)
  }
}
