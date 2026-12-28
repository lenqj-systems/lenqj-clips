import type { Config } from '../config.ts'
import { DEMO_JOB, type DemoRow, type Demos } from '../demos/demos.ts'
import type { Hub } from '../events/hub.ts'
import type { MatchFacts } from '../games/facts.ts'
import type { JobRow, Jobs } from '../jobs/jobs.ts'
import type { Clock } from '../lib/clock.ts'
import { newId } from '../lib/ids.ts'
import { notFound, Refusal } from '../lib/refusal.ts'
import type { Matches, MatchRow } from '../matches/matches.ts'
import { hasJoined, type PlayerRow, type Players } from '../players/players.ts'
import type { Store } from '../store/database.ts'
import type { Rosters } from '../team/rosters.ts'
import { TEAM_JOB, type Teammates } from '../team/teammates.ts'
import { TEAM_MONTAGE, type VideoRow, type Videos } from '../videos/videos.ts'
import type { Flaw, Trade, VideoName, VideoState } from './line.ts'
import { Records } from './records.ts'

/** The code of a teammate's link: too long to guess. */
const CLAIM_CODE_LENGTH = 20

/** A job on a demo, with everyone it concerns: the player's own plays, or then their teammates'. */
interface Work {
  job: JobRow
  demo: DemoRow
  player: PlayerRow
}

/** The answer to a match the engine announces: whether its videos are wanted, and which of them are here. */
export interface Opened {
  goOn: boolean
  videos: VideoState[]
}

/** Work on a demo: turns what the engine sends into matches in the players' libraries, play by play. */
export class Intake implements Trade {
  readonly #db: Store
  readonly #clock: Clock
  readonly #jobs: Jobs
  readonly #hub: Hub
  readonly #demos: Demos
  readonly #players: Players
  readonly #matches: Matches
  readonly #videos: Videos
  readonly #teammates: Teammates
  readonly #rosters: Rosters
  readonly #records: Records
  readonly #teamPlays: boolean

  constructor(options: {
    db: Store
    clock: Clock
    jobs: Jobs
    hub: Hub
    demos: Demos
    players: Players
    matches: Matches
    videos: Videos
    teammates: Teammates
    rosters: Rosters
    config: Config
  }) {
    this.#db = options.db
    this.#clock = options.clock
    this.#jobs = options.jobs
    this.#hub = options.hub
    this.#demos = options.demos
    this.#players = options.players
    this.#matches = options.matches
    this.#videos = options.videos
    this.#teammates = options.teammates
    this.#rosters = options.rosters
    this.#records = new Records(options)
    this.#teamPlays = options.config.teamPlays
  }

  // ---------------------------------------------------------------- the job

  stands(job: JobRow): boolean {
    return this.#find(job) !== undefined
  }

  brief(job: JobRow) {
    const { demo, player } = this.#work(job)
    const mates = job.kind === TEAM_JOB && demo.match_id ? this.#teammates.of(demo.match_id) : undefined
    return {
      gameId: demo.game_id,
      demo: { id: demo.id, fileName: demo.file_name, sizeBytes: demo.size_bytes, date: demo.file_date },
      player: { steamId: player.steam_id, name: player.name },
      mates: mates?.map(({ steam_id, name }) => ({ steamId: steam_id, name })),
      videos: demo.match_id ? this.#videosIn(demo.match_id) : [],
    }
  }

  /** The demo as its player uploaded it. */
  demoFile(job: JobRow): string {
    return this.#demos.file(this.#work(job).demo.id)
  }

  /** Tells the player how far their demo is, or everyone who waits for the teammates' plays. */
  tell(job: JobRow): void {
    const demo = this.#demos.byId(job.subject_id)
    if (!demo) return
    if (job.kind === DEMO_JOB) this.#hub.tell(demo.player_id, 'demos')
    const match = this.#matches.byId(demo.match_id ?? '')
    if (match) this.#teammates.tell(match.checksum)
  }

  moved(job: JobRow): void {
    this.tell(job)
    this.#demos.tellWaiting()
  }

  /** Videos that never came are forgotten. After the player's own plays come their teammates', from the same demo. */
  async finish(job: JobRow): Promise<{ next: string | null }> {
    const { demo, player } = this.#work(job)
    const match = this.#ownMatch(job)
    if (job.kind === TEAM_JOB) {
      await this.#closeTeam(job)
      this.#jobs.finish(job.id)
      this.#demos.letFileGo(demo.id)
      return { next: null }
    }
    await this.#matches.finish(match.id)
    const teamToo = this.#db.transaction(() => {
      const teamToo = this.#lineUpTeam(demo, match)
      this.#jobs.finish(job.id)
      this.#demos.settle(demo, 'ready')
      return teamToo
    })()
    this.#hub.tell(player.id, 'library', 'stats')
    this.#rosters.tellTeamsOf(player.id)
    return { next: teamToo ? TEAM_JOB : null }
  }

  async refuse(job: JobRow, flaw: Flaw): Promise<boolean> {
    // The player's own plays came from this demo, so it is not the demo's fault.
    if (job.kind === TEAM_JOB) return false
    const { demo } = this.#work(job)
    this.#refuseDemo(job, flaw)
    if (demo.match_id) await this.#matches.letGo(demo.match_id)
    return true
  }

  async giveUp(job: JobRow): Promise<void> {
    const { demo } = this.#work(job)
    if (job.kind === TEAM_JOB) await this.#closeTeam(job)
    else if (demo.match_id && this.#videos.ofMatch(demo.match_id).length > 0) await this.finish(job)
    else this.#demos.settle(demo, 'failed')
    this.#demos.letFileGo(demo.id)
  }

  // ---------------------------------------------------------------- matches

  /** Records the player's match and its videos to come. Not wanted when they have this match already: the job is over then. */
  openMatch(job: JobRow, facts: MatchFacts): Opened {
    const { demo, player } = this.#work(job)
    if (facts.gameId !== demo.game_id) throw new Refusal(400, 'invalid', { problems: 'the match is of another game' })
    const known = this.#matches.find(player.id, facts.checksum)
    if (known && (known.done_at !== null || this.#isBeingMade(known.id, demo.id))) {
      this.#refuseDemo(job, 'already-here')
      this.moved(job)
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
    this.#rosters.tellTeamsOf(player.id)
    return { goOn: true, videos: this.#videosIn(id) }
  }

  /**
   * Records the same match from a teammate's side, in that teammate's library. Not wanted when they have it from
   * somewhere else, or when they have no plays in it and no account to keep the numbers in.
   */
  openMateMatch(job: JobRow, steamId: string, facts: MatchFacts): Opened {
    const { player } = this.#work(job)
    const own = this.#ownMatch(job)
    const mate = this.#teammates.of(own.id).find((row) => row.steam_id === steamId)
    if (!mate || facts.checksum !== own.checksum || facts.gameId !== own.game_id) throw new Refusal(400, 'invalid', { problems: 'that player is no teammate in this match' })

    const account = this.#players.bySteamId(steamId)
    const known = account && this.#matches.find(account.id, own.checksum)
    const wanted = known ? known.uploaded_by === player.id && known.done_at === null : hasJoined(account) || facts.plays.length > 0
    const id = known?.id ?? newId()
    this.#db.transaction(() => {
      this.#teammates.found(own.id, steamId, facts.plays.length)
      if (!wanted) return
      const owner = this.#players.fromDemo(steamId, mate.name)
      this.#records.save(id, owner, facts, { uploadedBy: player.id, claimCode: hasJoined(account) ? null : newId(CLAIM_CODE_LENGTH) })
    })()
    this.#teammates.tell(own.checksum)
    return { goOn: wanted, videos: wanted ? this.#videosIn(id) : [] }
  }

  // ---------------------------------------------------------------- videos

  /** A video of the player's match, or of the same match as the teammate with this Steam ID has it. */
  video(job: JobRow, { key, steamId }: VideoName): VideoRow {
    const row = this.#videos.named(this.#matchOf(job, steamId).id, key)
    if (!row) throw notFound()
    return row
  }

  /** It shows in its player's library. */
  videoReady(_job: JobRow, video: VideoRow, durationSec: number): void {
    const match = this.#matches.behind(video)
    if (!match) throw notFound()
    // A team montage has its place among the team: it does not make a match new again.
    const inLibrary = video.key !== TEAM_MONTAGE
    const now = this.#clock().toISOString()
    this.#db.transaction(() => {
      this.#videos.setReady(video.id, durationSec)
      if (inLibrary) this.#db.prepare('UPDATE matches SET fresh_at = ?, shown_at = coalesce(shown_at, ?) WHERE id = ?').run(now, now, match.id)
    })()
    if (inLibrary) this.#hub.tell(match.player_id, 'library', 'stats')
    this.#teammates.tell(match.checksum)
    this.#rosters.tellTeamsOf(match.player_id)
  }

  // ---------------------------------------------------------------- inside

  #find(job: JobRow): Work | undefined {
    const demo = this.#demos.byId(job.subject_id)
    const player = demo && this.#players.byId(demo.player_id)
    return player ? { job, demo, player } : undefined
  }

  #work(job: JobRow): Work {
    const work = this.#find(job)
    if (!work) throw new Refusal(409, 'lost-job')
    return work
  }

  #refuseDemo(job: JobRow, reason: NonNullable<DemoRow['refusal']>): void {
    const { demo } = this.#work(job)
    this.#db.transaction(() => {
      this.#jobs.finish(job.id)
      this.#demos.settle(demo, 'rejected', reason)
    })()
  }

  /** Puts the teammates' plays in line, unless another copy of the same match brought them already or is about to. */
  #lineUpTeam(demo: DemoRow, match: MatchRow): boolean {
    if (this.#teammates.of(match.id).length === 0) return false
    const last = this.#teammates.job(match.checksum)
    if (last && last.state !== 'failed') return false
    this.#records.addTeamMontage(match)
    this.#jobs.add(TEAM_JOB, demo.id)
    return true
  }

  /** What came of the teammates' plays is what there is. */
  async #closeTeam(job: JobRow): Promise<void> {
    const { player } = this.#work(job)
    const own = this.#ownMatch(job)
    for (const match of this.#matches.broughtBy(player.id, own.checksum)) {
      if (match.done_at !== null) continue
      await this.#matches.finish(match.id)
      this.#hub.tell(match.player_id, 'library', 'stats')
    }
    await this.#videos.removeUnfinished(own.id)
    this.#rosters.tellTeamsOf(player.id)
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

  #ownMatch(job: JobRow): MatchRow {
    const match = this.#matches.byId(this.#work(job).demo.match_id ?? '')
    if (!match) throw new Refusal(409, 'invalid', { problems: 'the match was never sent' })
    return match
  }

  #matchOf(job: JobRow, steamId: string | undefined): MatchRow {
    const own = this.#ownMatch(job)
    if (steamId === undefined) return own
    const account = this.#players.bySteamId(steamId)
    const theirs = account && this.#matches.find(account.id, own.checksum)
    if (!theirs) throw notFound()
    // They uploaded a copy of their own since, which makes these videos now.
    if (theirs.uploaded_by !== own.player_id || theirs.done_at !== null) throw new Refusal(409, 'not-needed')
    return theirs
  }
}
