import path from 'node:path'
import type { Config } from '../config.ts'
import { DEMO_JOB, type DemoRow, type Demos } from '../demos/demos.ts'
import type { Hub } from '../events/hub.ts'
import type { MatchFacts } from '../games/facts.ts'
import type { JobRow, Jobs } from '../jobs/jobs.ts'
import { before, DAY, type Clock } from '../lib/clock.ts'
import { newId } from '../lib/ids.ts'
import type { Log } from '../lib/log.ts'
import { PartialFiles } from '../lib/partialFiles.ts'
import { notFound, Refusal } from '../lib/refusal.ts'
import type { Matches, MatchRow } from '../matches/matches.ts'
import type { PlayerRow, Players } from '../players/players.ts'
import type { Store } from '../store/database.ts'
import { TEAM_JOB, type Teammates } from '../team/teammates.ts'
import { TEAM_MONTAGE, type Part, type VideoRow, type Videos } from '../videos/videos.ts'
import { Records } from './records.ts'

/** The kinds of work there are, first come the plays someone is waiting for. */
export const KINDS = [DEMO_JOB, TEAM_JOB] as const
export type Kind = (typeof KINDS)[number]

/** Longer than any montage, bigger than any of its files. */
export const MAX_VIDEO_BYTES = 4_000_000_000
/** The code of a teammate's link: too long to guess. */
const CLAIM_CODE_LENGTH = 20

/** A job on a demo, with everyone it concerns: the player's own plays, or then their teammates'. */
export interface Work {
  job: JobRow
  demo: DemoRow
  player: PlayerRow
}

/** What the engine already sent for a match, so a second try goes on from there. */
export interface VideoState {
  key: string
  ready: boolean
  parts: Part[]
}

/** The answer to a match the engine announces: whether its videos are wanted, and which of them are here. */
export interface Opened {
  goOn: boolean
  videos: VideoState[]
}

/** Turns what the engine sends into matches in the players' libraries, play by play. */
export class Intake {
  readonly #db: Store
  readonly #clock: Clock
  readonly #log: Log
  readonly #jobs: Jobs
  readonly #hub: Hub
  readonly #demos: Demos
  readonly #players: Players
  readonly #matches: Matches
  readonly #videos: Videos
  readonly #teammates: Teammates
  readonly #records: Records
  readonly #teamPlays: boolean
  readonly #incoming: PartialFiles

  constructor(options: {
    db: Store
    clock: Clock
    log: Log
    jobs: Jobs
    hub: Hub
    demos: Demos
    players: Players
    matches: Matches
    videos: Videos
    teammates: Teammates
    config: Config
  }) {
    this.#db = options.db
    this.#clock = options.clock
    this.#log = options.log
    this.#jobs = options.jobs
    this.#hub = options.hub
    this.#demos = options.demos
    this.#players = options.players
    this.#matches = options.matches
    this.#videos = options.videos
    this.#teammates = options.teammates
    this.#records = new Records(options)
    this.#teamPlays = options.config.teamPlays
    this.#incoming = new PartialFiles(path.join(options.config.dataDir, 'incoming'))
  }

  // ---------------------------------------------------------------- jobs

  /** Gives a worker the next job of the kinds it knows. */
  claim(worker: string, kinds: readonly Kind[]): Work | undefined {
    for (const kind of KINDS.filter((known) => kinds.includes(known))) {
      for (let job = this.#jobs.claim(kind, worker); job; job = this.#jobs.claim(kind, worker)) {
        const work = this.#work(job)
        if (work) {
          this.#log.info(`job ${job.id}: ${worker} took demo ${work.demo.id} (${kind}), attempt ${job.attempt}`)
          this.#moved(work)
          return work
        }
        // The demo went away in the meantime.
        this.#jobs.finish(job.id)
      }
    }
    return undefined
  }

  /** The work behind a claim that still stands. */
  held(jobId: string, lease: string): Work {
    const job = this.#jobs.held(jobId, lease)
    const work = job && this.#work(job)
    if (!work) throw new Refusal(409, 'lost-job')
    return work
  }

  /** The worker is alive, and says how far it is. It hears when someone's own plays should go first. */
  progress(work: Work, step: object | undefined): { stepAside: boolean } {
    const { job } = work
    const said = step && JSON.stringify(step)
    this.#jobs.beat(job.id, said)
    if (said && said !== job.step) this.#tell(work)
    return { stepAside: job.kind === TEAM_JOB && this.#jobs.waiting(DEMO_JOB).length > 0 }
  }

  /**
   * Everything that can be made has been; videos that never came are forgotten. Says whether the teammates' plays
   * of the same demo come next.
   */
  async finish(work: Work): Promise<{ next: Kind | null }> {
    const { job, demo, player } = work
    const match = this.#ownMatch(work)
    if (job.kind === TEAM_JOB) {
      await this.#closeTeam(work)
      this.#jobs.finish(job.id)
      this.#demos.letFileGo(demo.id)
      this.#moved(work)
      this.#log.info(`job ${job.id}: done, the teammates of match ${match.id}`)
      return { next: null }
    }
    await this.#matches.finish(match.id)
    const teamToo = this.#db.transaction(() => {
      const teamToo = this.#lineUpTeam(demo, match)
      this.#jobs.finish(job.id)
      this.#demos.settle(demo, 'ready')
      return teamToo
    })()
    this.#log.info(`job ${job.id}: done, match ${match.id}`)
    this.#hub.tell(player.id, 'library', 'stats')
    this.#moved(work)
    return { next: teamToo ? TEAM_JOB : null }
  }

  /** The demo cannot become plays, and trying again would not change that. */
  async refuse(work: Work, reason: NonNullable<DemoRow['refusal']>): Promise<void> {
    const { job, demo } = work
    // The player's own plays came from this demo, so it is not the demo's fault.
    if (job.kind === TEAM_JOB) return this.giveBack(work, reason, false)
    const matchId = this.#demos.byId(demo.id)?.match_id
    this.#refused(work, reason)
    if (matchId) await this.#matches.letGo(matchId)
    this.#log.info(`job ${job.id}: refused, ${reason}`)
  }

  /** Something broke on our side. The job goes back in line, or, after enough tries, we make do with what came. */
  async giveBack(work: Work, error: string, again: boolean): Promise<void> {
    const { job, demo } = work
    const state = this.#jobs.fail(job.id, error, again)
    this.#log.error(`job ${job.id}: attempt ${job.attempt} failed, ${state === 'queued' ? 'back in line' : 'given up'}: ${error}`)
    if (state === 'failed') {
      const matchId = this.#demos.byId(demo.id)?.match_id
      if (job.kind === TEAM_JOB) await this.#closeTeam(work)
      else if (matchId && this.#videos.ofMatch(matchId).length > 0) await this.finish(work)
      else this.#demos.settle(demo, 'failed')
      this.#demos.letFileGo(demo.id)
    }
    this.#moved(work)
  }

  /** The worker was stopped by its owner, or stepped aside. The job waits for it, or for another one. */
  release(work: Work): void {
    const { job } = work
    this.#jobs.release(job.id)
    this.#log.info(`job ${job.id}: ${job.worker} stopped, back in line`)
    this.#moved(work)
  }

  /** Puts back the jobs of workers that went silent, and clears what their uploads left behind. */
  async sweep(): Promise<void> {
    for (const job of this.#jobs.silent()) {
      const work = this.#work(job)
      if (work) await this.giveBack(work, 'the worker went silent', true)
      else this.#jobs.finish(job.id)
    }
    await this.#incoming.sweep(new Date(before(this.#clock, DAY)))
  }

  // ---------------------------------------------------------------- matches

  /** The videos of the demo's match that the engine knows about, finished or not. */
  videosOf(demo: DemoRow): VideoState[] {
    return demo.match_id ? this.#videosIn(demo.match_id) : []
  }

  /** Records the player's match and its videos to come. Not wanted when they have this match already: the job is over then. */
  openMatch(work: Work, facts: MatchFacts): Opened {
    const { demo, player } = work
    if (facts.gameId !== demo.game_id) throw new Refusal(400, 'invalid', { problems: 'the match is of another game' })
    const known = this.#matches.find(player.id, facts.checksum)
    if (known && (known.done_at !== null || this.#isBeingMade(known.id, demo.id))) {
      this.#refused(work, 'already-here')
      return { goOn: false, videos: [] }
    }
    // One that a teammate's demo began is the player's own from here on, with what is already in it.
    const id = known?.id ?? newId()
    this.#db.transaction(() => {
      this.#records.save(id, player, facts)
      if (this.#teamPlays) this.#teammates.remember(id, player, facts)
      this.#demos.linkMatch(demo.id, id)
    })()
    this.#hub.tell(player.id, 'demos')
    this.#teammates.tell(facts.checksum)
    return { goOn: true, videos: this.#videosIn(id) }
  }

  /**
   * Records the same match from a teammate's side, in that teammate's library. Not wanted when they have it from
   * somewhere else, or when they have no plays in it and no account to keep the numbers in.
   */
  openMateMatch(work: Work, steamId: string, facts: MatchFacts): Opened {
    const { player } = work
    const own = this.#ownMatch(work)
    const mate = this.#teammates.of(own.id).find((row) => row.steam_id === steamId)
    if (!mate || facts.checksum !== own.checksum || facts.gameId !== own.game_id) throw new Refusal(400, 'invalid', { problems: 'that player is no teammate in this match' })

    const account = this.#players.bySteamId(steamId)
    const hasJoined = account !== undefined && account.joined_at !== null
    const known = account && this.#matches.find(account.id, own.checksum)
    const wanted = known ? known.uploaded_by === player.id && known.done_at === null : hasJoined || facts.plays.length > 0
    const id = known?.id ?? newId()
    this.#db.transaction(() => {
      this.#teammates.found(own.id, steamId, facts.plays.length)
      if (!wanted) return
      const owner = this.#players.fromDemo(steamId, mate.name)
      this.#records.save(id, owner, facts, { uploadedBy: player.id, claimCode: hasJoined ? null : newId(CLAIM_CODE_LENGTH) })
    })()
    this.#teammates.tell(own.checksum)
    return { goOn: wanted, videos: wanted ? this.#videosIn(id) : [] }
  }

  // ---------------------------------------------------------------- videos

  /** Takes the next part of a video's file, for the player's match or that of the teammate with this Steam ID. */
  async receive(work: Work, steamId: string | undefined, key: string, part: Part, body: ReadableStream<Uint8Array>, at: { offset: number; size: number }): Promise<number> {
    const video = this.#video(this.#matchOf(work, steamId), key)
    if (at.size < 1 || at.size > MAX_VIDEO_BYTES) throw new Refusal(413, 'part-too-big', { maxBytes: MAX_VIDEO_BYTES })
    const name = `${video.id}.${part}`
    // A worker that starts a file again means it: what is left of the first try goes.
    if (at.offset === 0) await this.#incoming.drop(name)
    const received = await this.#incoming.write(name, at.offset, body, at.size)
    this.#jobs.beat(work.job.id)
    if (received === at.size) {
      this.#incoming.finish(name, this.#videos.file(video.id, part))
      this.#videos.addFile(video.id, part, received)
    }
    return received
  }

  /** A video has all its files: it shows in its player's library. */
  videoReady(work: Work, steamId: string | undefined, key: string, durationSec: number): void {
    const match = this.#matchOf(work, steamId)
    const video = this.#video(match, key)
    const parts = this.#videos.parts(video.id)
    if (!parts.includes('poster') || parts.length < 2) throw new Refusal(409, 'invalid', { problems: 'a video needs a picture and at least one format' })
    const now = this.#clock().toISOString()
    this.#db.transaction(() => {
      this.#db.prepare('UPDATE videos SET ready_at = ?, duration_sec = ? WHERE id = ?').run(now, durationSec, video.id)
      // A team montage has its place among the team: it does not make a match new again.
      if (key !== TEAM_MONTAGE) this.#db.prepare('UPDATE matches SET fresh_at = ?, shown_at = coalesce(shown_at, ?) WHERE id = ?').run(now, now, match.id)
    })()
    this.#jobs.beat(work.job.id)
    if (key !== TEAM_MONTAGE) this.#hub.tell(match.player_id, 'library', 'stats')
    this.#teammates.tell(match.checksum)
  }

  // ---------------------------------------------------------------- inside

  #work(job: JobRow): Work | undefined {
    const demo = this.#demos.byId(job.subject_id)
    const player = demo && this.#players.byId(demo.player_id)
    return player ? { job, demo, player } : undefined
  }

  /** Tells the player how far their demo is, or everyone who waits for the teammates' plays. */
  #tell({ job, demo, player }: Work): void {
    if (job.kind === DEMO_JOB) this.#hub.tell(player.id, 'demos')
    const match = this.#matches.byId(this.#demos.byId(demo.id)?.match_id ?? '')
    if (match) this.#teammates.tell(match.checksum)
  }

  /** A job started or ended: the ones behind it moved too. */
  #moved(work: Work): void {
    this.#tell(work)
    this.#demos.tellWaiting()
  }

  #refused(work: Work, reason: NonNullable<DemoRow['refusal']>): void {
    this.#db.transaction(() => {
      this.#jobs.finish(work.job.id)
      this.#demos.settle(work.demo, 'rejected', reason)
    })()
    this.#moved(work)
  }

  /** Puts the teammates' plays in line, unless another copy of the same match brought them already or is about to. */
  #lineUpTeam(demo: DemoRow, match: MatchRow): boolean {
    if (this.#teammates.of(match.id).length === 0) return false
    const before = this.#teammates.job(match.checksum)
    if (before && before.state !== 'failed') return false
    this.#records.addTeamMontage(match)
    this.#jobs.add(TEAM_JOB, demo.id)
    return true
  }

  /** What came of the teammates' plays is what there is. */
  async #closeTeam(work: Work): Promise<void> {
    const own = this.#ownMatch(work)
    for (const match of this.#matches.broughtBy(work.player.id, own.checksum)) {
      if (match.done_at !== null) continue
      await this.#matches.finish(match.id)
      this.#hub.tell(match.player_id, 'library', 'stats')
    }
    await this.#videos.removeUnfinished(own.id)
  }

  /** Another copy of the same match's demo is on its way right now. */
  #isBeingMade(matchId: string, demoId: string): boolean {
    return this.#db.prepare(`SELECT 1 FROM demos WHERE match_id = ? AND id <> ? AND state = 'processing'`).get(matchId, demoId) !== undefined
  }

  #videosIn(matchId: string): VideoState[] {
    return this.#db
      .prepare<[string], VideoRow>('SELECT * FROM videos WHERE match_id = ? ORDER BY round, key')
      .all(matchId)
      .map((row) => ({ key: row.key, ready: row.ready_at !== null, parts: this.#videos.parts(row.id) }))
  }

  #ownMatch({ demo }: Work): MatchRow {
    const match = this.#matches.byId(this.#demos.byId(demo.id)?.match_id ?? '')
    if (!match) throw new Refusal(409, 'invalid', { problems: 'the match was never sent' })
    return match
  }

  #matchOf(work: Work, steamId: string | undefined): MatchRow {
    const own = this.#ownMatch(work)
    if (steamId === undefined) return own
    const account = this.#players.bySteamId(steamId)
    const theirs = account && this.#matches.find(account.id, own.checksum)
    if (!theirs) throw notFound()
    // They uploaded a copy of their own since, which makes these videos now.
    if (theirs.uploaded_by !== work.player.id || theirs.done_at !== null) throw new Refusal(409, 'not-needed')
    return theirs
  }

  #video(match: MatchRow, key: string): VideoRow {
    const row = this.#videos.named(match.id, key)
    if (!row) throw notFound()
    return row
  }
}
