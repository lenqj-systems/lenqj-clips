import type { Creator, Picture, Player } from '../contract.ts'
import type { Clock } from '../lib/clock.ts'
import { newId } from '../lib/ids.ts'
import type { Store } from '../store/database.ts'
import { freeHandle } from './handles.ts'

export interface PlayerRow {
  id: string
  handle: string
  steam_id: string
  name: string
  avatar: string | null
  show_stats: number
  created_at: string
  /** When they first signed in. Null for someone known only from a teammate's demo. */
  joined_at: string | null
}

/** What a sign-in provider says about someone. */
export interface Profile {
  name: string
  avatar?: string | undefined
}

const LONGEST_NAME = 64
export const NAMELESS = 'Player'

/** The site knows a player by their handle; the database's own id never leaves the server. */
export function toPlayer(row: PlayerRow): Player {
  return { id: row.handle, name: row.name, ...faceOf(row) }
}

/** Their picture on Steam, if there is one. */
export function faceOf(row: Pick<PlayerRow, 'avatar'>): { avatar?: Picture } {
  return row.avatar ? { avatar: { src: row.avatar } } : {}
}

/** Whether someone has signed in here, and is not only known from a demo. */
export function hasJoined(row: PlayerRow | undefined): row is PlayerRow {
  return row !== undefined && row.joined_at !== null
}

export class Players {
  readonly #db: Store
  readonly #clock: Clock

  constructor(db: Store, clock: Clock) {
    this.#db = db
    this.#clock = clock
  }

  byId(id: string): PlayerRow | undefined {
    return this.#db.prepare<[string], PlayerRow>('SELECT * FROM players WHERE id = ?').get(id)
  }

  /** Someone's page. Who has not signed in yet has none. */
  byHandle(handle: string): PlayerRow | undefined {
    return this.#db.prepare<[string], PlayerRow>('SELECT * FROM players WHERE handle = ? AND joined_at IS NOT NULL').get(handle.toLowerCase())
  }

  bySteamId(steamId: string): PlayerRow | undefined {
    return this.#db.prepare<[string], PlayerRow>('SELECT * FROM players WHERE steam_id = ?').get(steamId)
  }

  /**
   * The player behind a Steam account, made the first time they sign in. Their name and picture follow
   * Steam at every sign-in; the handle stays, so links to their page keep working.
   */
  fromSteam(steamId: string, profile: Profile | undefined): PlayerRow {
    const known = this.bySteamId(steamId)
    const name = cleanName(profile?.name ?? '') || known?.name || NAMELESS
    const avatar = profile ? (profile.avatar ?? null) : (known?.avatar ?? null)
    const now = this.#clock().toISOString()
    const newHandle = () => freeHandle(name, (handle) => this.byHandle(handle) !== undefined)
    if (known) {
      // Steam did not give a name the first time: the handle made up for it can still change.
      const first = known.joined_at === null || (known.name === NAMELESS && name !== NAMELESS)
      const row: PlayerRow = { ...known, handle: first ? newHandle() : known.handle, name, avatar, joined_at: known.joined_at ?? now }
      this.#db.prepare('UPDATE players SET handle = @handle, name = @name, avatar = @avatar, joined_at = @joined_at WHERE id = @id').run(row)
      return row
    }
    return this.#insert({ handle: newHandle(), steam_id: steamId, name, avatar, joined_at: now })
  }

  /**
   * The player a demo names. For someone who never signed in this keeps their place until they do, under the name
   * they had in the newest demo; until then nothing on the site leads to them but a teammate's link.
   */
  fromDemo(steamId: string, name: string): PlayerRow {
    const known = this.bySteamId(steamId)
    if (!known) return this.#insert({ handle: `~${steamId}`, steam_id: steamId, name, avatar: null, joined_at: null })
    if (known.joined_at !== null) return known
    this.#db.prepare('UPDATE players SET name = ? WHERE id = ?').run(name, known.id)
    return { ...known, name }
  }

  #insert(player: Pick<PlayerRow, 'handle' | 'steam_id' | 'name' | 'avatar' | 'joined_at'>): PlayerRow {
    const row: PlayerRow = { ...player, id: newId(), show_stats: 0, created_at: this.#clock().toISOString() }
    this.#db
      .prepare(
        `INSERT INTO players (id, handle, steam_id, name, avatar, show_stats, created_at, joined_at)
         VALUES (@id, @handle, @steam_id, @name, @avatar, @show_stats, @created_at, @joined_at)`,
      )
      .run(row)
    return row
  }

  setShowStats(playerId: string, on: boolean): void {
    this.#db.prepare('UPDATE players SET show_stats = ? WHERE id = ?').run(on ? 1 : 0, playerId)
  }

  follow(followerId: string, followedId: string, on: boolean): void {
    if (followerId === followedId) return
    const sql = on ? 'INSERT OR IGNORE INTO follows (follower_id, followed_id) VALUES (?, ?)' : 'DELETE FROM follows WHERE follower_id = ? AND followed_id = ?'
    this.#db.prepare(sql).run(followerId, followedId)
  }

  followers(playerId: string): number {
    return this.#db.prepare<[string], { n: number }>('SELECT count(*) AS n FROM follows WHERE followed_id = ?').get(playerId)?.n ?? 0
  }

  /** A player as the community sees them: with their followers, and whether the one asking is among them. */
  toCreator(row: PlayerRow, viewerId: string | undefined): Creator {
    const following = viewerId ? this.#db.prepare('SELECT 1 FROM follows WHERE follower_id = ? AND followed_id = ?').get(viewerId, row.id) !== undefined : false
    return { ...toPlayer(row), followers: this.followers(row.id), following }
  }

  /** The most followed players with something posted, the one asking left out. */
  popular(count: number, viewerId: string | undefined): PlayerRow[] {
    return this.#db
      .prepare<[string, number], PlayerRow>(
        `SELECT p.* FROM players p
         WHERE p.id <> ? AND EXISTS (SELECT 1 FROM videos v WHERE v.player_id = p.id AND v.posted_at IS NOT NULL)
         ORDER BY (SELECT count(*) FROM follows f WHERE f.followed_id = p.id) DESC,
                  (SELECT sum(v.views) FROM videos v WHERE v.player_id = p.id AND v.posted_at IS NOT NULL) DESC, p.created_at
         LIMIT ?`,
      )
      .all(viewerId ?? '', count)
  }

  /** Players with something posted whose name or handle holds these words. */
  named(words: string, count: number): PlayerRow[] {
    return this.#db
      .prepare<[string, string, number], PlayerRow>(
        `SELECT p.* FROM players p
         WHERE (p.name LIKE ? ESCAPE '\\' OR p.handle LIKE ? ESCAPE '\\')
           AND EXISTS (SELECT 1 FROM videos v WHERE v.player_id = p.id AND v.posted_at IS NOT NULL)
         ORDER BY (SELECT count(*) FROM follows f WHERE f.followed_id = p.id) DESC, p.name LIMIT ?`,
      )
      .all(containing(words), containing(words), count)
  }
}

/** A LIKE pattern for text that holds these words as they are, their own % and _ included. */
export function containing(words: string): string {
  return `%${words.replace(/[\\%_]/g, '\\$&')}%`
}

/** A name as shown on the site: no control or direction marks that could hide or reorder text around it. */
export function cleanName(name: string): string {
  return [...name.replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu, '').trim()].slice(0, LONGEST_NAME).join('')
}
