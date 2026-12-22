import path from 'node:path'
import type { MatchStats, ScoreboardRow } from '../contract.ts'
import { DEMO_JOB, type DemoRow, type Demos } from '../demos/demos.ts'
import type { Hub } from '../events/hub.ts'
import type { MatchFacts } from '../games/facts.ts'
import { gameOf } from '../games/index.ts'
import type { JobRow, Jobs } from '../jobs/jobs.ts'
import { before, DAY, type Clock } from '../lib/clock.ts'
import { newId } from '../lib/ids.ts'
import type { Log } from '../lib/log.ts'
import { PartialFiles } from '../lib/partialFiles.ts'
import { notFound, Refusal } from '../lib/refusal.ts'
import type { Matches, MatchDetail } from '../matches/matches.ts'
import type { PlayerRow, Players } from '../players/players.ts'
import type { Store } from '../store/database.ts'
import type { Part, VideoRow, Videos } from '../videos/videos.ts'

/** The engine's name for the video that holds all the plays of a match. */
const MONTAGE = 'montage'
/** Longer than any montage, bigger than any of its files. */
export const MAX_VIDEO_BYTES = 4_000_000_000

/** A job on a demo, with everyone it concerns. */
export interface DemoWork {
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

/** Turns what the engine sends into a match in the player's library, play by play. */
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
    dataDir: string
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
    this.#incoming = new PartialFiles(path.join(options.dataDir, 'incoming'))
  }

  /** Gives the next demo in line to a worker. */
  claim(worker: string): DemoWork | undefined {
    const job = this.#jobs.claim([DEMO_JOB], worker)
    if (!job) return undefined
    const work = this.#work(job)
    if (!work) {
      // The demo went away in the meantime.
      this.#jobs.finish(job.id)
      return this.claim(worker)
    }
    this.#log.info(`job ${job.id}: ${worker} took demo ${work.demo.id}, attempt ${job.attempt}`)
    this.#hub.tell(work.player.id, 'demos')
    this.#demos.tellWaiting()
    return work
  }

  /** The work behind a claim that still stands. */
  held(jobId: string, lease: string): DemoWork {
    const job = this.#jobs.held(jobId, lease)
    const work = job && this.#work(job)
    if (!work) throw new Refusal(409, 'lost-job')
    return work
  }

  videosOf(demo: DemoRow): VideoState[] {
    return demo.match_id ? this.#videosIn(demo.match_id).map((row) => ({ key: row.key, ready: row.ready_at !== null, parts: this.#videos.parts(row.id) })) : []
  }

  /** The worker is alive, and says how far it is. */
  progress({ job, player }: DemoWork, step: object | undefined): void {
    const said = step && JSON.stringify(step)
    this.#jobs.beat(job.id, said)
    if (said && said !== job.step) this.#hub.tell(player.id, 'demos')
  }

  /**
   * Records the match and the videos to come. False when the player already has this match from another demo:
   * the job is over then.
   */
  openMatch(work: DemoWork, facts: MatchFacts): boolean {
    const { demo, player, job } = work
    const game = gameOf(facts.gameId)
    const own = facts.team.find((row) => row.steamId === player.steam_id)
    if (!game || facts.gameId !== demo.game_id || !own) throw new Refusal(400, 'invalid', { problems: 'the match is not this player’s, or not this game’s' })

    const known = this.#db
      .prepare<[string, string], { id: string; done_at: string | null }>('SELECT id, done_at FROM matches WHERE player_id = ? AND checksum = ?')
      .get(player.id, facts.checksum)
    if (known && (known.done_at !== null || this.#isBeingMade(known.id, demo.id))) {
      this.#demos.settle(demo, 'rejected', 'already-here')
      this.#close(job)
      return false
    }

    const matchId = known?.id ?? newId()
    this.#db.transaction(() => {
      this.#saveMatch(matchId, player, facts)
      this.#savePlays(matchId, player, facts)
      this.#demos.linkMatch(demo.id, matchId)
    })()
    this.#hub.tell(player.id, 'demos')
    return true
  }

  /** Takes the next part of a video's file. */
  async receive(work: DemoWork, key: string, part: Part, body: ReadableStream<Uint8Array>, at: { offset: number; size: number }): Promise<number> {
    const video = this.#video(work, key)
    if (at.size < 1 || at.size > MAX_VIDEO_BYTES) throw new Refusal(413, 'part-too-big', { maxBytes: MAX_VIDEO_BYTES })
    const name = `${video.id}.${part}`
    // A worker that starts a file again means it: what is left of the first try goes.
    if (at.offset === 0) await this.#incoming.drop(name)
    const received = await this.#incoming.write(name, at.offset, body, at.size)
    this.#jobs.beat(work.job.id)
    if (received === at.size) {
      await this.#incoming.finish(name, this.#videos.file(video.id, part))
      this.#videos.addFile(video.id, part, received)
    }
    return received
  }

  /** A video has all its files: it shows in the player's library. */
  videoReady(work: DemoWork, key: string, durationSec: number): void {
    const video = this.#video(work, key)
    const parts = this.#videos.parts(video.id)
    if (!parts.includes('poster') || parts.length < 2) throw new Refusal(409, 'invalid', { problems: 'a video needs a picture and at least one format' })
    const now = this.#clock().toISOString()
    this.#db.transaction(() => {
      this.#db.prepare('UPDATE videos SET ready_at = ?, duration_sec = ? WHERE id = ?').run(now, durationSec, video.id)
      this.#db.prepare('UPDATE matches SET fresh_at = ?, shown_at = coalesce(shown_at, ?) WHERE id = ?').run(now, now, video.match_id)
    })()
    this.#jobs.beat(work.job.id)
    this.#hub.tell(work.player.id, 'library', 'stats')
  }

  /** Everything that can be made from the demo has been. Plays that never came are forgotten. */
  async finish({ job, demo, player }: DemoWork): Promise<void> {
    const matchId = this.#demos.byId(demo.id)?.match_id
    if (!matchId) throw new Refusal(409, 'invalid', { problems: 'the match was never sent' })
    await this.#matches.finish(matchId)
    this.#demos.settle(demo, 'ready')
    this.#close(job)
    this.#log.info(`job ${job.id}: done, match ${matchId}`)
    this.#hub.tell(player.id, 'library', 'stats', 'demos')
  }

  /** The demo cannot become plays, and trying again would not change that. */
  async refuse({ job, demo }: DemoWork, reason: NonNullable<DemoRow['refusal']>): Promise<void> {
    const matchId = this.#demos.byId(demo.id)?.match_id
    this.#demos.settle(demo, 'rejected', reason)
    if (matchId) await this.#matches.letGo(matchId)
    this.#close(job)
    this.#log.info(`job ${job.id}: refused, ${reason}`)
  }

  /** Something broke on our side. The demo goes back in line, or, after enough tries, we make do with what came. */
  async giveBack(work: DemoWork, error: string, again: boolean): Promise<void> {
    const { job, demo, player } = work
    const state = this.#jobs.fail(job.id, error, again)
    this.#log.error(`job ${job.id}: attempt ${job.attempt} failed, ${state === 'queued' ? 'back in line' : 'given up'}: ${error}`)
    const matchId = this.#demos.byId(demo.id)?.match_id
    if (state === 'failed' && matchId && this.#videosIn(matchId).some((row) => row.ready_at !== null)) await this.finish(work)
    else if (state === 'failed') this.#demos.settle(demo, 'failed')
    this.#hub.tell(player.id, 'demos')
    this.#demos.tellWaiting()
  }

  /** The worker was stopped by its owner. The demo waits for it, or for another one. */
  release({ job, player }: DemoWork): void {
    this.#jobs.release(job.id)
    this.#log.info(`job ${job.id}: ${job.worker} stopped, back in line`)
    this.#hub.tell(player.id, 'demos')
    this.#demos.tellWaiting()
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

  // ---------------------------------------------------------------- inside

  #work(job: JobRow): DemoWork | undefined {
    const demo = this.#demos.byId(job.subject_id)
    const player = demo && this.#players.byId(demo.player_id)
    return player ? { job, demo, player } : undefined
  }

  #close(job: JobRow): void {
    this.#jobs.finish(job.id)
    this.#demos.tellWaiting()
  }

  /** Another copy of the same match's demo is on its way right now. */
  #isBeingMade(matchId: string, demoId: string): boolean {
    return this.#db.prepare(`SELECT 1 FROM demos WHERE match_id = ? AND id <> ? AND state = 'processing'`).get(matchId, demoId) !== undefined
  }

  #videosIn(matchId: string): VideoRow[] {
    return this.#db.prepare<[string], VideoRow>('SELECT * FROM videos WHERE match_id = ? ORDER BY round, key').all(matchId)
  }

  #video(work: DemoWork, key: string): VideoRow {
    const matchId = this.#demos.byId(work.demo.id)?.match_id ?? ''
    const row = this.#db.prepare<[string, string], VideoRow>('SELECT * FROM videos WHERE match_id = ? AND key = ?').get(matchId, key)
    if (!row) throw notFound()
    return row
  }

  #saveMatch(id: string, player: PlayerRow, facts: MatchFacts): void {
    const game = gameOf(facts.gameId)
    const own = facts.team.find((row) => row.steamId === player.steam_id)
    if (!game || !own) return
    const stats: MatchStats = {
      kills: own.kills,
      deaths: own.deaths,
      assists: own.assists,
      adr: Math.round(own.adr),
      headshotKills: own.headshotKills,
      kast: Math.round(own.kast),
      rating: round2(own.rating),
    }
    const board = (rows: MatchFacts['team']) => rows.map((row) => toBoardRow(row, player.steam_id)).sort((a, b) => b.kills - a.kills || a.deaths - b.deaths)
    const detail: MatchDetail = {
      rounds: facts.rounds,
      team: board(facts.team),
      opponents: board(facts.opponents),
      weapons: facts.weapons.map(({ weapon, kills }) => ({ weapon: game.weaponName(weapon), kills })),
    }
    this.#db
      .prepare(
        `INSERT INTO matches (id, player_id, game_id, checksum, map_id, source_id, played_on, us, them, stats, detail, created_at)
         VALUES (@id, @player_id, @game_id, @checksum, @map_id, @source_id, @played_on, @us, @them, @stats, @detail, @created_at)
         ON CONFLICT (id) DO UPDATE SET map_id = @map_id, source_id = @source_id, played_on = @played_on, us = @us, them = @them, stats = @stats, detail = @detail`,
      )
      .run({
        id,
        player_id: player.id,
        game_id: facts.gameId,
        checksum: facts.checksum,
        map_id: game.mapId(facts.map),
        source_id: game.sourceId(facts.source, facts.mode),
        played_on: new Date(facts.playedOn).toISOString(),
        us: facts.score.us,
        them: facts.score.them,
        stats: JSON.stringify(stats),
        detail: JSON.stringify(detail),
        created_at: this.#clock().toISOString(),
      })
  }

  #savePlays(matchId: string, player: PlayerRow, facts: MatchFacts): void {
    const game = gameOf(facts.gameId)
    if (!game) return
    const save = this.#db.prepare(
      `INSERT INTO videos (id, kind, match_id, player_id, key, title, duration_sec, round, tag, weapon, kills, weight, kinds)
       VALUES (@id, @kind, @match_id, @player_id, @key, @title, @duration_sec, @round, @tag, @weapon, @kills, @weight, @kinds)
       ON CONFLICT (match_id, key) DO UPDATE SET title = @title, round = @round, tag = @tag, weapon = @weapon, kills = @kills, weight = @weight, kinds = @kinds`,
    )
    const base = { match_id: matchId, player_id: player.id }
    for (const play of facts.plays) {
      const { tag, title, weapon, kinds, weight } = game.describe(play)
      save.run({ ...base, id: newId(), kind: 'play', key: play.key, title, duration_sec: play.durationSec, round: play.round, tag, weapon, kills: play.kills.length, weight, kinds: JSON.stringify(kinds) })
    }
    if (facts.plays.length > 0) {
      const title = `${game.mapName(game.mapId(facts.map))} ${facts.score.us}–${facts.score.them} montage`
      save.run({ ...base, id: newId(), kind: 'montage', key: MONTAGE, title, duration_sec: 0, round: 0, tag: '', weapon: '', kills: 0, weight: 0, kinds: '[]' })
    }
    this.#videos.markBest(matchId)
  }
}

function toBoardRow(row: MatchFacts['team'][number], ownSteamId: string): ScoreboardRow {
  return {
    name: row.name,
    you: row.steamId === ownSteamId,
    kills: row.kills,
    deaths: row.deaths,
    assists: row.assists,
    adr: Math.round(row.adr),
    headshots: row.kills > 0 ? Math.round((row.headshotKills / row.kills) * 100) : 0,
    kast: Math.round(row.kast),
    rating: round2(row.rating),
  }
}

function round2(value: number): number {
  return Math.round(value * 100) / 100
}
