import type { Config } from '../config.ts'
import { MONTAGE_PLAYS, montageLength, montageName, type MontageStatus, type OwnMontage } from '../contract.ts'
import type { Hub } from '../events/hub.ts'
import type { JobRow, Jobs } from '../jobs/jobs.ts'
import { checkSpace } from '../lib/diskSpace.ts'
import { newId } from '../lib/ids.ts'
import { notFound, Refusal } from '../lib/refusal.ts'
import type { Store } from '../store/database.ts'
import type { Rosters } from '../team/rosters.ts'
import { MIX, type Part, type VideoRow, type Videos } from '../videos/videos.ts'
import type { Trade, VideoName } from '../worker/line.ts'

/** The job kind for joining plays that are already out into one video. It is about that video. */
export const MONTAGE_JOB = 'montage'

/** The montage a player asks for. */
export interface NewMontage {
  playIds: readonly string[]
  title?: string | undefined
}

/**
 * Montages players ask for themselves: any of their own plays, in the order they like, or those of their team in a match.
 * The engine only joins what is on the site already, so the game does not run for it and it takes minutes.
 */
export class Montages implements Trade {
  readonly #db: Store
  readonly #jobs: Jobs
  readonly #hub: Hub
  readonly #videos: Videos
  readonly #rosters: Rosters
  readonly #config: Config

  constructor(options: { db: Store; jobs: Jobs; hub: Hub; videos: Videos; rosters: Rosters; config: Config }) {
    this.#db = options.db
    this.#jobs = options.jobs
    this.#hub = options.hub
    this.#videos = options.videos
    this.#rosters = options.rosters
    this.#config = options.config
  }

  // ---------------------------------------------------------------- the player's side

  /** The player's montages, the newest first. The ones they made for their team are on its page. */
  of(playerId: string): OwnMontage[] {
    return this.#db
      .prepare<[string], VideoRow>('SELECT * FROM videos WHERE player_id = ? AND match_id IS NULL AND team_id IS NULL ORDER BY created_at DESC, rowid DESC')
      .all(playerId)
      .map((row) => this.#toMontage(row))
  }

  async make(playerId: string, { playIds, title }: NewMontage): Promise<OwnMontage> {
    const { min, max } = MONTAGE_PLAYS
    if (playIds.length < min || playIds.length > max || new Set(playIds).size < playIds.length) {
      throw new Refusal(400, 'invalid', { problems: `a montage has ${min} to ${max} plays, each of them once` })
    }
    const plays = playIds.map((id) => this.#videos.own(playerId, id))
    if (plays.some((play) => play.kind !== 'play')) throw notFound()
    await this.checkRoom(plays)
    return this.start(playerId, plays, { title: title || montageName(plays) })
  }

  /** Whether the disk has room for a montage of these plays: its files come to about as much as theirs. */
  checkRoom(plays: readonly VideoRow[]): Promise<void> {
    return checkSpace(this.#config, sum(plays.flatMap((play) => Object.values(this.#videos.sizes(play.id)))))
  }

  /**
   * Puts a montage of these plays in line. It is the player's; one made for their team shows there too. Nothing in here
   * waits, so two requests at once cannot both take the last place.
   */
  start(playerId: string, plays: readonly VideoRow[], { title, teamId = null }: { title: string; teamId?: string | null }): OwnMontage {
    const limit = this.#config.montagesAtOnce
    if (this.#underway(playerId) >= limit) throw new Refusal(429, 'too-many-montages', { limit })
    const id = newId()
    const best = plays.reduce((best, play) => (play.weight > best.weight ? play : best))
    this.#db.transaction(() => {
      this.#videos.add({
        id,
        kind: 'montage',
        match_id: null,
        player_id: playerId,
        key: MIX,
        title,
        duration_sec: montageLength(plays.map((play) => play.duration_sec)),
        team_id: teamId,
      })
      this.#videos.lendPicture(best.id, id)
      const save = this.#db.prepare('INSERT INTO montage_plays (montage_id, place, play_id) VALUES (?, ?, ?)')
      plays.forEach((play, place) => save.run(id, place, play.id))
      this.#jobs.add(MONTAGE_JOB, id)
    })()
    const video = this.#own(playerId, id)
    this.#tell([video])
    return this.#toMontage(video)
  }

  /** Sends a montage our side failed on back to the line. */
  retry(playerId: string, id: string): OwnMontage {
    const video = this.#own(playerId, id)
    if (this.status(video).kind !== 'failed') throw new Refusal(409, 'not-failed')
    this.#jobs.drop(id)
    this.#jobs.add(MONTAGE_JOB, id)
    this.#tell([video])
    return this.#toMontage(video)
  }

  /** Deletes a montage, whether it is out or still on its way. Its plays stay. */
  async remove(playerId: string, id: string): Promise<void> {
    const video = this.#own(playerId, id)
    // An engine that is at it hears so the next time it speaks.
    this.#jobs.drop(id)
    await this.#videos.remove(id)
    this.#tell([video])
    if (video.posted_at) this.#hub.tell(playerId, 'community', 'sharing', 'social')
    this.#tellWaiting()
  }

  /** Where a montage is on its way. */
  status(row: VideoRow): MontageStatus {
    if (row.ready_at) return { kind: 'ready', posted: row.posted_at !== null, video: this.#videos.watch(row) }
    const job = this.#jobs.about(row.id)
    if (job?.state === 'running') return { kind: 'making' }
    if (job?.state === 'queued') return { kind: 'waiting', ahead: this.#jobs.ahead(job) }
    return { kind: 'failed' }
  }

  // ---------------------------------------------------------------- the engine's side

  stands(job: JobRow): boolean {
    return this.#videos.byId(job.subject_id) !== undefined
  }

  brief(job: JobRow) {
    const video = this.#video(job)
    return {
      montage: { id: video.id, title: video.title },
      plays: this.#videos.inMix(video.id).map((play) => ({ id: play.id, durationSec: play.duration_sec, files: this.#videos.sizes(play.id) })),
      videos: [{ key: MIX, ready: video.ready_at !== null, parts: this.#videos.parts(video.id) }],
    }
  }

  /** A file of one of the plays that go into the montage. */
  playFile(job: JobRow, playId: string, part: Part): string {
    if (!this.#videos.inMix(this.#video(job).id).some((play) => play.id === playId)) throw notFound()
    return this.#videos.file(playId, part)
  }

  tell(job: JobRow): void {
    const video = this.#videos.byId(job.subject_id)
    if (video) this.#tell([video])
  }

  moved(job: JobRow): void {
    this.tell(job)
    this.#tellWaiting()
  }

  video(job: JobRow, { key }: VideoName): VideoRow {
    const video = this.#video(job)
    if (key !== video.key) throw notFound()
    return video
  }

  videoReady(job: JobRow, video: VideoRow, durationSec: number): void {
    this.#videos.setReady(video.id, durationSec)
    this.tell(job)
  }

  async finish(job: JobRow): Promise<{ next: null }> {
    if (!this.#video(job).ready_at) throw new Refusal(409, 'invalid', { problems: 'the montage was never sent' })
    this.#jobs.finish(job.id)
    return Promise.resolve({ next: null })
  }

  /** The player reads that it failed off its job, and can have it tried again. */
  giveUp(): Promise<void> {
    return Promise.resolve()
  }

  // ---------------------------------------------------------------- inside

  /** How many of the player's montages are still being made. */
  #underway(playerId: string): number {
    return (
      this.#db
        .prepare<[string, string], { n: number }>(
          `SELECT count(*) AS n FROM jobs JOIN videos ON videos.id = jobs.subject_id
           WHERE jobs.kind = ? AND jobs.state IN ('queued', 'running') AND videos.player_id = ?`,
        )
        .get(MONTAGE_JOB, playerId)?.n ?? 0
    )
  }

  /** The montages still in line see their place move when another one starts or ends. */
  #tellWaiting(): void {
    this.#tell(this.#jobs.waiting(MONTAGE_JOB).flatMap((id) => this.#videos.byId(id) ?? []))
  }

  /** Something about these montages changed, for whoever has them on a page: their player, or the team they are for. */
  #tell(videos: readonly VideoRow[]): void {
    for (const playerId of new Set(videos.map((video) => video.player_id))) this.#hub.tell(playerId, 'studio')
    for (const teamId of new Set(videos.map((video) => video.team_id))) if (teamId) this.#rosters.tellTeam(teamId)
  }

  #own(playerId: string, id: string): VideoRow {
    const row = this.#videos.byId(id)
    if (row?.player_id !== playerId || row.key !== MIX) throw notFound()
    return row
  }

  #video(job: JobRow): VideoRow {
    const row = this.#videos.byId(job.subject_id)
    if (!row) throw new Refusal(409, 'lost-job')
    return row
  }

  #toMontage(row: VideoRow): OwnMontage {
    return {
      id: row.id,
      title: row.title,
      playIds: this.#videos.inMix(row.id).map((play) => play.id),
      picture: this.#videos.picture(row),
      durationSec: Math.round(row.duration_sec),
      madeAt: row.created_at,
      status: this.status(row),
    }
  }
}

function sum(values: readonly number[]): number {
  return values.reduce((total, value) => total + value, 0)
}
