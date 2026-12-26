import path from 'node:path'
import type { JobRow, Jobs } from '../jobs/jobs.ts'
import { before, DAY, type Clock } from '../lib/clock.ts'
import type { Log } from '../lib/log.ts'
import { PartialFiles } from '../lib/partialFiles.ts'
import { Refusal } from '../lib/refusal.ts'
import type { Part, VideoRow, Videos } from '../videos/videos.ts'

/** Longer than any montage, bigger than any of its files. */
export const MAX_VIDEO_BYTES = 4_000_000_000

/** Which of a job's videos the engine means: by its name for it, and by whose it is when it is a teammate's. */
export interface VideoName {
  key: string
  steamId?: string | undefined
}

/** What the engine already sent of a video, so a second try goes on from there. */
export interface VideoState {
  key: string
  ready: boolean
  parts: Part[]
}

/** Why something can never become videos, however often it is tried. */
export type Flaw = 'not-a-demo' | 'not-in-demo'

/**
 * A kind of work, from the side that knows what its jobs are about. The line hands the jobs out and takes the
 * files in; everything a player sees of it is up to the trade.
 */
export interface Trade {
  /** Whether what the job is about still exists. */
  stands(job: JobRow): boolean
  /** What the engine needs to know to do it. */
  brief(job: JobRow): object
  /** The job got further: whoever waits for it hears. */
  tell(job: JobRow): void
  /** It started or ended: the ones behind it moved too. */
  moved(job: JobRow): void
  /** The video the engine means. */
  video(job: JobRow, name: VideoName): VideoRow
  /** A video has all its files. */
  videoReady(job: JobRow, video: VideoRow, durationSec: number): void
  /** The engine made all it could. The answer names the kind of work that comes next on the same thing, if any. */
  finish(job: JobRow): Promise<{ next: string | null }>
  /** What the job is about cannot become videos. False when that cannot be: then something broke on our side. */
  refuse?(job: JobRow, flaw: Flaw): Promise<boolean>
  /** It failed too often, or trying again cannot help: what came is what there is. */
  giveUp(job: JobRow): Promise<void>
}

/** A kind of work, and who knows it. */
export interface Post {
  kind: string
  trade: Trade
  /** Nobody sits waiting for it, so in the middle of it the engine lets everything before it go first. */
  makesWay?: boolean
}

/** The work waiting for the engine: who holds which job, how far they are, and the files that come of it. */
export class Line {
  readonly #jobs: Jobs
  readonly #videos: Videos
  readonly #clock: Clock
  readonly #log: Log
  readonly #posts: readonly Post[]
  readonly #incoming: PartialFiles

  /** The kinds of work come in the order they are given out. */
  constructor(options: { jobs: Jobs; videos: Videos; clock: Clock; log: Log; dataDir: string; posts: readonly Post[] }) {
    this.#jobs = options.jobs
    this.#videos = options.videos
    this.#clock = options.clock
    this.#log = options.log
    this.#posts = options.posts
    this.#incoming = new PartialFiles(path.join(options.dataDir, 'incoming'))
  }

  // ---------------------------------------------------------------- jobs

  /** Gives a worker the next job of the kinds it knows, with what it needs to know to do it. */
  claim(worker: string, kinds: readonly string[]): { job: JobRow; brief: object } | undefined {
    for (const { kind, trade } of this.#posts.filter((post) => kinds.includes(post.kind))) {
      for (let job = this.#jobs.claim(kind, worker); job; job = this.#jobs.claim(kind, worker)) {
        if (trade.stands(job)) {
          this.#log.info(`job ${job.id}: ${worker} took ${kind} ${job.subject_id}, attempt ${job.attempt}`)
          trade.moved(job)
          return { job, brief: trade.brief(job) }
        }
        // What it is about went away in the meantime.
        this.#jobs.finish(job.id)
      }
    }
    return undefined
  }

  /** The job behind a claim that still stands. */
  held(jobId: string, lease: string): JobRow {
    const job = this.#jobs.held(jobId, lease)
    if (!job || !this.#trade(job).stands(job)) throw new Refusal(409, 'lost-job')
    return job
  }

  /** The worker is alive, and says how far it is. It hears when something more urgent should go first. */
  progress(job: JobRow, step: object | undefined): { stepAside: boolean } {
    const said = step && JSON.stringify(step)
    this.#jobs.beat(job.id, said)
    if (said && said !== job.step) this.#trade(job).tell(job)
    return { stepAside: this.#shouldMakeWay(job) }
  }

  /** Everything that can be made has been. */
  async finish(job: JobRow): Promise<{ next: string | null }> {
    const trade = this.#trade(job)
    const next = await trade.finish(job)
    trade.moved(job)
    this.#log.info(`job ${job.id}: done`)
    return next
  }

  /** What the job is about cannot become videos, and trying again would not change that. */
  async refuse(job: JobRow, flaw: Flaw): Promise<void> {
    const trade = this.#trade(job)
    if (!(await trade.refuse?.(job, flaw))) return this.giveBack(job, flaw, false)
    trade.moved(job)
    this.#log.info(`job ${job.id}: refused, ${flaw}`)
  }

  /** Something broke on our side. The job goes back in line or, after enough tries, we make do with what came. */
  async giveBack(job: JobRow, error: string, again: boolean): Promise<void> {
    const trade = this.#trade(job)
    const state = this.#jobs.fail(job.id, error, again)
    this.#log.error(`job ${job.id}: attempt ${job.attempt} failed, ${state === 'queued' ? 'back in line' : 'given up'}: ${error}`)
    if (state === 'failed') await trade.giveUp(job)
    trade.moved(job)
  }

  /** The worker was stopped by its owner, or made way. The job waits for it, or for another one. */
  release(job: JobRow): void {
    this.#jobs.release(job.id)
    this.#log.info(`job ${job.id}: ${job.worker} stopped, back in line`)
    this.#trade(job).moved(job)
  }

  /** Puts back the jobs of workers that went silent, and clears what their uploads left behind. */
  async sweep(): Promise<void> {
    for (const job of this.#jobs.silent()) {
      if (this.#trade(job).stands(job)) await this.giveBack(job, 'the worker went silent', true)
      else this.#jobs.finish(job.id)
    }
    await this.#incoming.sweep(new Date(before(this.#clock, DAY)))
  }

  // ---------------------------------------------------------------- videos

  /** Takes the next part of a video's file. */
  async receive(job: JobRow, name: VideoName, part: Part, body: ReadableStream<Uint8Array>, at: { offset: number; size: number }): Promise<number> {
    const video = this.#trade(job).video(job, name)
    if (at.size < 1 || at.size > MAX_VIDEO_BYTES) throw new Refusal(413, 'part-too-big', { maxBytes: MAX_VIDEO_BYTES })
    const file = `${video.id}.${part}`
    // A worker that starts a file again means it: what is left of the first try goes.
    if (at.offset === 0) await this.#incoming.drop(file)
    const received = await this.#incoming.write(file, at.offset, body, at.size)
    // The job can go to someone else, and what it is about can be deleted, while the part is on its way.
    this.held(job.id, job.lease ?? '')
    this.#jobs.beat(job.id)
    if (received === at.size) {
      this.#incoming.finish(file, this.#videos.file(video.id, part))
      this.#videos.addFile(video.id, part, received)
    }
    return received
  }

  /** A video has all its files: its player can watch it. */
  videoReady(job: JobRow, name: VideoName, durationSec: number): void {
    const trade = this.#trade(job)
    const video = trade.video(job, name)
    const parts = this.#videos.parts(video.id)
    if (!parts.includes('poster') || parts.length < 2) throw new Refusal(409, 'invalid', { problems: 'a video needs a picture and at least one format' })
    trade.videoReady(job, video, durationSec)
    this.#jobs.beat(job.id)
  }

  // ---------------------------------------------------------------- inside

  #shouldMakeWay(job: JobRow): boolean {
    const place = this.#posts.findIndex((post) => post.kind === job.kind)
    return this.#posts[place]?.makesWay === true && this.#posts.slice(0, place).some(({ kind }) => this.#jobs.waiting(kind).length > 0)
  }

  #trade(job: JobRow): Trade {
    const post = this.#posts.find(({ kind }) => kind === job.kind)
    // Left in the database by a version of the server that knew it.
    if (!post) throw new Refusal(409, 'lost-job')
    return post.trade
  }
}
