import { copyFileSync, mkdirSync, statSync } from 'node:fs'
import { rm } from 'node:fs/promises'
import path from 'node:path'
import type { Picture, VideoFiles } from '../contract.ts'
import type { Hub } from '../events/hub.ts'
import { dayOf, type Clock } from '../lib/clock.ts'
import { newId } from '../lib/ids.ts'
import { notFound, Refusal } from '../lib/refusal.ts'
import type { Store } from '../store/database.ts'

export interface VideoRow {
  id: string
  kind: 'play' | 'montage'
  /** The match it was cut from; a montage its player put together comes from none. */
  match_id: string | null
  player_id: string
  key: string
  title: string
  duration_sec: number
  round: number
  tag: string
  weapon: string
  kills: number
  weight: number
  best: number
  kinds: string
  created_at: string
  ready_at: string | null
  posted_at: string | null
  views: number
  rep: number
  /** The team a montage was made for, which has it too. */
  team_id: string | null
}

/** A video that is public. */
export type PostedRow = VideoRow & { posted_at: string }

/** A video that is still to be made, by what is known of it. */
export type ComingVideo = Pick<VideoRow, 'kind' | 'match_id' | 'player_id' | 'key' | 'title'> & Partial<VideoRow>

export interface CommentRow {
  id: string
  video_id: string
  author_id: string
  text: string
  written_at: string
}

/** The files a video can have: one per output format of the site, and the picture shown before it plays. */
export const PARTS = {
  wide: { file: 'wide.mp4', type: 'video/mp4' },
  tall: { file: 'tall.mp4', type: 'video/mp4' },
  poster: { file: 'poster.jpg', type: 'image/jpeg' },
} as const satisfies Readonly<Record<string, { file: string; type: string }>>

/** The engine's names for the videos that are more than one play: the player's montage, their team's, and one they put together themselves. */
export const MONTAGE = 'montage'
export const TEAM_MONTAGE = 'team'
export const MIX = 'mix'

export type Part = keyof typeof PARTS

export function isPart(name: string): name is Part {
  return Object.hasOwn(PARTS, name)
}

const POSTER: Part = 'poster'

/** Whether a montage shows the plays of a whole team, not only its owner's. */
export function isOfTeam(video: Pick<VideoRow, 'key' | 'team_id'>): boolean {
  return video.key === TEAM_MONTAGE || video.team_id !== null
}

/** The players' videos: their files, who may see them, and what the community did with them. */
export class Videos {
  readonly #db: Store
  readonly #clock: Clock
  readonly #hub: Hub
  readonly #folder: string

  constructor(options: { db: Store; clock: Clock; hub: Hub; dataDir: string }) {
    this.#db = options.db
    this.#clock = options.clock
    this.#hub = options.hub
    this.#folder = path.join(options.dataDir, 'videos')
    mkdirSync(this.#folder, { recursive: true })
  }

  // ---------------------------------------------------------------- finding them

  byId(id: string): VideoRow | undefined {
    return this.#db.prepare<[string], VideoRow>('SELECT * FROM videos WHERE id = ?').get(id)
  }

  /** The video, when it is public. A private one is not told apart from one that does not exist. */
  posted(id: string): PostedRow | undefined {
    return this.#db.prepare<[string], PostedRow>('SELECT * FROM videos WHERE id = ? AND posted_at IS NOT NULL').get(id)
  }

  /**
   * The video, when this player or visitor may have this file of it: one of a public video, or of their own.
   * Its player sees its picture from the start; everything else once the video is whole.
   */
  open(id: string, part: Part, viewerId: string | undefined): VideoRow | undefined {
    const row = this.byId(id)
    if (!row?.ready_at) return row?.player_id === viewerId && part === POSTER ? row : undefined
    return row.posted_at || row.player_id === viewerId ? row : undefined
  }

  /** One of this player's own videos, once it is finished. */
  own(playerId: string, id: string): VideoRow {
    const row = this.byId(id)
    if (row?.player_id !== playerId || !row.ready_at) throw notFound()
    return row
  }

  /** A match's finished videos, in the order they were played; the montage comes last. */
  ofMatch(matchId: string): VideoRow[] {
    return this.#db
      .prepare<[string], VideoRow>(`SELECT * FROM videos WHERE match_id = ? AND ready_at IS NOT NULL ORDER BY kind = 'montage', round, key`)
      .all(matchId)
  }

  /** How many plays a match has, the ones still to come included. */
  playsIn(matchId: string): number {
    return this.#db.prepare<[string], { n: number }>(`SELECT count(*) AS n FROM videos WHERE match_id = ? AND kind = 'play'`).get(matchId)?.n ?? 0
  }

  /** A match's video by the engine's name for it, finished or still to come. */
  named(matchId: string, key: string): VideoRow | undefined {
    return this.#db.prepare<[string, string], VideoRow>('SELECT * FROM videos WHERE match_id = ? AND key = ?').get(matchId, key)
  }

  /** The plays a player put together into this montage, in their order. */
  inMix(id: string): VideoRow[] {
    return this.#db.prepare<[string], VideoRow>('SELECT videos.* FROM montage_plays JOIN videos ON videos.id = play_id WHERE montage_id = ? ORDER BY place').all(id)
  }

  /** The montages made for a team, the newest first. */
  madeFor(teamId: string): VideoRow[] {
    return this.#db.prepare<[string], VideoRow>('SELECT * FROM videos WHERE team_id = ? ORDER BY created_at DESC, rowid DESC').all(teamId)
  }

  /** Everything a player posted, newest first. */
  postedBy(playerId: string): PostedRow[] {
    return this.#db.prepare<[string], PostedRow>('SELECT * FROM videos WHERE player_id = ? AND posted_at IS NOT NULL ORDER BY posted_at DESC, id').all(playerId)
  }

  // ---------------------------------------------------------------- making them

  /** Writes down a video that is to be made. One its match has already keeps what there is of it. */
  add(video: ComingVideo): void {
    this.#db
      .prepare(
        `INSERT INTO videos (id, kind, match_id, player_id, key, title, duration_sec, round, tag, weapon, kills, weight, kinds, created_at, team_id)
         VALUES (@id, @kind, @match_id, @player_id, @key, @title, @duration_sec, @round, @tag, @weapon, @kills, @weight, @kinds, @created_at, @team_id)
         ON CONFLICT (match_id, key) DO UPDATE SET title = @title, round = @round, tag = @tag, weapon = @weapon, kills = @kills, weight = @weight, kinds = @kinds`,
      )
      .run({ id: newId(), duration_sec: 0, round: 0, tag: '', weapon: '', kills: 0, weight: 0, kinds: '[]', created_at: this.#now(), team_id: null, ...video })
  }

  /** A video is whole: from here on its player can watch it. */
  setReady(id: string, durationSec: number): void {
    this.#db.prepare('UPDATE videos SET ready_at = ?, duration_sec = ? WHERE id = ?').run(this.#now(), durationSec, id)
  }

  /** Deletes a video, with its files and everything people left on it. */
  async remove(id: string): Promise<void> {
    this.#db.prepare('DELETE FROM videos WHERE id = ?').run(id)
    await this.#clear(id)
  }

  /** The montages a player made for a team are only theirs from here on. */
  leaveTeam(playerId: string, teamId: string): void {
    this.#db.prepare('UPDATE videos SET team_id = NULL WHERE player_id = ? AND team_id = ?').run(playerId, teamId)
  }

  /** Forgets the videos of a match that never became whole. */
  async removeUnfinished(matchId: string): Promise<void> {
    const gone = this.#db.prepare<[string], { id: string }>('DELETE FROM videos WHERE match_id = ? AND ready_at IS NULL RETURNING id').all(matchId)
    for (const { id } of gone) await this.#clear(id)
  }

  /** One play of a match is its best. */
  markBest(matchId: string): void {
    this.#db
      .prepare(
        `UPDATE videos SET best = (id = (SELECT id FROM videos WHERE match_id = @matchId AND kind = 'play' ORDER BY weight DESC, round LIMIT 1))
         WHERE match_id = @matchId AND kind = 'play'`,
      )
      .run({ matchId })
  }

  // ---------------------------------------------------------------- files

  file(id: string, part: Part): string {
    return path.join(this.#folder, id, PARTS[part].file)
  }

  /** Records that a file is in its place. */
  addFile(id: string, part: Part, sizeBytes: number): void {
    this.#db.prepare('INSERT OR REPLACE INTO video_files (video_id, part, size_bytes) VALUES (?, ?, ?)').run(id, part, sizeBytes)
  }

  parts(id: string): Part[] {
    return Object.keys(this.sizes(id)) as Part[]
  }

  /** The files there are, and how many bytes each of them has. */
  sizes(id: string): Partial<Record<Part, number>> {
    const files = this.#db.prepare<[string], { part: string; size_bytes: number }>('SELECT part, size_bytes FROM video_files WHERE video_id = ?').all(id)
    return Object.fromEntries(files.filter(({ part }) => isPart(part)).map(({ part, size_bytes }) => [part, size_bytes]))
  }

  /** Gives a video the picture of another one, so it has a face before it is made. */
  lendPicture(from: string, to: string): void {
    const target = this.file(to, POSTER)
    mkdirSync(path.dirname(target), { recursive: true })
    copyFileSync(this.file(from, POSTER), target)
    this.addFile(to, POSTER, statSync(target).size)
  }

  picture(row: Pick<VideoRow, 'id'>): Picture {
    return { src: this.#address(row.id, POSTER) }
  }

  /** Where the video can be watched, by format. */
  watch(row: Pick<VideoRow, 'id'>): VideoFiles {
    return Object.fromEntries(
      this.parts(row.id)
        .filter((part) => part !== POSTER)
        .map((part) => [part, this.#address(row.id, part)]),
    )
  }

  #address(id: string, part: Part): string {
    return `/media/${id}/${PARTS[part].file}`
  }

  #clear(id: string): Promise<void> {
    return rm(path.join(this.#folder, id), { recursive: true, force: true })
  }

  // ---------------------------------------------------------------- public or private

  /** Makes one of the player's videos public, or private again. */
  setPosted(playerId: string, id: string, on: boolean): VideoRow {
    const row = this.own(playerId, id)
    if ((row.posted_at !== null) === on) return row
    const posted_at = on ? this.#now() : null
    this.#db.prepare('UPDATE videos SET posted_at = ? WHERE id = ?').run(posted_at, id)
    this.#hub.tell(playerId, 'library', 'studio', 'community', 'sharing', 'social')
    return { ...row, posted_at }
  }

  // ---------------------------------------------------------------- the community

  hasRep(id: string, playerId: string | undefined): boolean {
    return playerId !== undefined && this.#db.prepare('SELECT 1 FROM rep WHERE video_id = ? AND player_id = ?').get(id, playerId) !== undefined
  }

  /** Gives a player's +rep to someone else's public video, or takes it back. */
  setRep(playerId: string, id: string, on: boolean): void {
    const video = this.posted(id)
    if (!video) throw notFound()
    if (video.player_id === playerId) throw new Refusal(403, 'own-video')
    this.#db.transaction(() => {
      const given = this.#db
        .prepare<[string, string], { given_at: string }>('SELECT given_at FROM rep WHERE video_id = ? AND player_id = ?')
        .get(id, playerId)
      if ((given !== undefined) === on) return
      const at = given?.given_at ?? this.#now()
      if (on) this.#db.prepare('INSERT INTO rep (video_id, player_id, given_at) VALUES (?, ?, ?)').run(id, playerId, at)
      else this.#db.prepare('DELETE FROM rep WHERE video_id = ? AND player_id = ?').run(id, playerId)
      this.#count(id, dayOf(at), 'rep', on ? 1 : -1)
    })()
    this.#hub.tell(video.player_id, 'social', 'sharing')
  }

  /** The comments under a video, newest first. */
  comments(id: string): CommentRow[] {
    return this.#db.prepare<[string], CommentRow>('SELECT * FROM comments WHERE video_id = ? ORDER BY written_at DESC, rowid DESC').all(id)
  }

  comment(authorId: string, id: string, text: string): CommentRow {
    const video = this.posted(id)
    if (!video) throw notFound()
    const row: CommentRow = { id: newId(), video_id: id, author_id: authorId, text, written_at: this.#now() }
    this.#db.prepare('INSERT INTO comments (id, video_id, author_id, text, written_at) VALUES (@id, @video_id, @author_id, @text, @written_at)').run(row)
    for (const playerId of this.#others(video, authorId)) this.#hub.tell(playerId, 'social', 'sharing')
    return row
  }

  /** Who else is in the conversation under a video: its owner and everyone who wrote there. */
  #others(video: PostedRow, authorId: string): string[] {
    const wrote = this.#db.prepare<[string], { author_id: string }>('SELECT DISTINCT author_id FROM comments WHERE video_id = ?').all(video.id)
    const all = new Set([video.player_id, ...wrote.map((row) => row.author_id)])
    all.delete(authorId)
    return [...all]
  }

  /** Adds a view: one per viewer a day, and never the owner's own. */
  view(id: string, viewer: { playerId: string | undefined; hash: string }): void {
    const video = this.posted(id)
    if (!video) throw notFound()
    if (video.player_id === viewer.playerId) return
    const day = dayOf(this.#now())
    this.#db.transaction(() => {
      const first = this.#db.prepare('INSERT OR IGNORE INTO viewers (video_id, day, viewer_hash) VALUES (?, ?, ?)').run(id, day, viewer.hash).changes === 1
      if (first) this.#count(id, day, 'views', 1)
    })()
  }

  /** One more (or less) in the total and in that day's count. */
  #count(id: string, day: string, what: 'views' | 'rep', change: 1 | -1): void {
    this.#db.prepare(`UPDATE videos SET ${what} = max(0, ${what} + ?) WHERE id = ?`).run(change, id)
    this.#db.prepare('INSERT OR IGNORE INTO video_days (video_id, day) VALUES (?, ?)').run(id, day)
    this.#db.prepare(`UPDATE video_days SET ${what} = max(0, ${what} + ?) WHERE video_id = ? AND day = ?`).run(change, id, day)
  }

  #now(): string {
    return this.#clock().toISOString()
  }
}
