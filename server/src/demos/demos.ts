import { mkdirSync } from 'node:fs'
import { readdir, rm, statfs } from 'node:fs/promises'
import path from 'node:path'
import type { Config } from '../config.ts'
import type { Demo, DemoStatus } from '../contract.ts'
import type { Hub } from '../events/hub.ts'
import { gameForFile, gameOf } from '../games/index.ts'
import type { Jobs } from '../jobs/jobs.ts'
import { before, DAY, MINUTE, type Clock } from '../lib/clock.ts'
import { isId, newId } from '../lib/ids.ts'
import { PartialFiles } from '../lib/partialFiles.ts'
import { notFound, Refusal } from '../lib/refusal.ts'
import type { Matches } from '../matches/matches.ts'
import type { Store } from '../store/database.ts'
import { HEAD_BYTES, sniff } from './sniff.ts'

export interface DemoRow {
  id: string
  player_id: string
  game_id: string
  file_name: string
  size_bytes: number
  received_bytes: number
  sha256: string | null
  file_date: string
  state: 'uploading' | 'processing' | 'rejected' | 'failed' | 'ready'
  refusal: Extract<DemoStatus, { kind: 'rejected' }>['reason'] | null
  match_id: string | null
  added_at: string
  changed_at: string
}

/** The job kind for turning a demo into plays. */
export const DEMO_JOB = 'demo'

/** With no bytes for this long, an upload counts as broken off. */
const STOPPED_AFTER_MS = 2 * MINUTE
/** How long an unfinished upload, or a demo our side failed on, waits for the player. */
const KEPT_MS = 7 * DAY

/** A file as the player's browser names it. */
export interface NewDemo {
  fileName: string
  sizeBytes: number
  modifiedAt?: string | undefined
}

/** An upload's place: the demo, and how much of its file is here. */
export interface Upload {
  demo: Demo
  received: number
}

/** Demos from the moment a player picks a file until its plays are in their library. */
export class Demos {
  readonly #db: Store
  readonly #clock: Clock
  readonly #jobs: Jobs
  readonly #hub: Hub
  readonly #matches: Matches
  readonly #config: Config
  readonly #uploads: PartialFiles
  readonly #folder: string
  /** Whole files on their way into the line. A sender whose connection broke may ask for it a second time. */
  readonly #closing = new Map<string, Promise<void>>()

  constructor(options: { db: Store; clock: Clock; jobs: Jobs; hub: Hub; matches: Matches; config: Config }) {
    this.#db = options.db
    this.#clock = options.clock
    this.#jobs = options.jobs
    this.#hub = options.hub
    this.#matches = options.matches
    this.#config = options.config
    this.#uploads = new PartialFiles(path.join(options.config.dataDir, 'uploads'))
    this.#folder = path.join(options.config.dataDir, 'demos')
    mkdirSync(this.#folder, { recursive: true })
  }

  byId(id: string): DemoRow | undefined {
    return this.#db.prepare<[string], DemoRow>('SELECT * FROM demos WHERE id = ?').get(id)
  }

  /** The unpacked-or-not file of a demo that waits for the engine. */
  file(id: string): string {
    return path.join(this.#folder, id)
  }

  /** The player's demos that are not plays yet, newest first. */
  list(playerId: string): Demo[] {
    return this.#db
      .prepare<[string], DemoRow>(`SELECT * FROM demos WHERE player_id = ? AND state <> 'ready' ORDER BY added_at DESC, rowid DESC`)
      .all(playerId)
      .map((row) => this.#toDemo(row))
  }

  /** Starts an upload, or picks up the same file where it broke off. */
  async begin(playerId: string, file: NewDemo): Promise<Upload> {
    const fileName = cleanFileName(file.fileName)
    const game = gameForFile(fileName)
    if (!game || file.sizeBytes === 0) return { demo: this.#toDemo(this.#insert(playerId, game?.id ?? '', { ...file, fileName }, 'rejected', 'not-a-demo')), received: 0 }
    if (file.sizeBytes > this.#config.maxDemoBytes) throw new Refusal(413, 'demo-too-big', { maxBytes: this.#config.maxDemoBytes })

    const unfinished = this.#db
      .prepare<[string, string, number], DemoRow>(`SELECT * FROM demos WHERE player_id = ? AND state = 'uploading' AND file_name = ? AND size_bytes = ?`)
      .get(playerId, fileName, file.sizeBytes)
    if (unfinished) {
      this.#set(unfinished.id, { received_bytes: await this.#uploads.size(unfinished.id) })
      return this.#place(unfinished.id)
    }

    const onTheWay = this.#db
      .prepare<[string], { n: number }>(`SELECT count(*) AS n FROM demos WHERE player_id = ? AND state IN ('uploading', 'processing')`)
      .get(playerId)
    if ((onTheWay?.n ?? 0) >= this.#config.demosAtOnce) throw new Refusal(429, 'too-many-demos', { limit: this.#config.demosAtOnce })
    await this.#checkSpace(file.sizeBytes)

    const row = this.#insert(playerId, game.id, { ...file, fileName }, 'uploading')
    this.#hub.tell(playerId, 'demos')
    return { demo: this.#toDemo(row), received: 0 }
  }

  /** Takes the next part of a file. With the last one, the demo goes in line for the engine. */
  async receive(playerId: string, id: string, offset: number, body: ReadableStream<Uint8Array>): Promise<Upload> {
    const row = this.#own(playerId, id)
    if (row.state !== 'uploading') throw new Refusal(409, 'not-uploading')
    let received: number
    try {
      received = await this.#uploads.write(id, offset, body, row.size_bytes)
    } finally {
      // Said even when the part broke off: what came before the break counts.
      const now = this.byId(id)
      if (now?.state === 'uploading') this.#set(id, { received_bytes: await this.#uploads.size(id) })
    }
    // The player may have cancelled while the part was on its way.
    if (this.byId(id)?.state !== 'uploading') throw notFound()

    if (offset === 0 && (await this.#isWrong(row))) await this.#refuse(row, 'not-a-demo')
    else if (received === row.size_bytes) await this.#close(row)
    this.#hub.tell(playerId, 'demos')
    return this.#place(id)
  }

  /** Stops an upload, takes a waiting demo out of the line, or clears a refused one off the list. */
  async remove(playerId: string, id: string): Promise<void> {
    const row = this.#own(playerId, id)
    if (row.state === 'ready') throw notFound()
    if (row.state === 'processing' && this.#jobs.about(id)?.state === 'running') throw new Refusal(409, 'started')
    this.#db.transaction(() => {
      this.#jobs.drop(id)
      this.#db.prepare('DELETE FROM demos WHERE id = ?').run(id)
    })()
    if (row.match_id) await this.#matches.letGo(row.match_id)
    await this.#uploads.drop(id)
    await rm(this.file(id), { force: true })
    this.#hub.tell(playerId, 'demos')
    this.tellWaiting()
  }

  /** Sends a demo our side failed on back to the line. */
  retry(playerId: string, id: string): Demo {
    const row = this.#own(playerId, id)
    if (row.state !== 'failed') throw new Refusal(409, 'not-failed')
    this.#jobs.drop(id)
    this.#jobs.add(DEMO_JOB, id)
    this.settle(row, 'processing')
    return this.#place(id).demo
  }

  /** Records where a demo ended up. */
  settle(row: DemoRow, state: DemoRow['state'], refusal: DemoRow['refusal'] = null): void {
    this.#set(row.id, { state, refusal, ...(state === 'rejected' ? { match_id: null } : {}) })
    this.letFileGo(row.id)
    this.#hub.tell(row.player_id, 'demos')
  }

  /** Deletes a demo's file, unless someone may still need it. */
  letFileGo(id: string): void {
    // One that is still being read stays for now; the next sweep finds it.
    if (this.#isDoneWith(id)) rm(this.file(id), { force: true }).catch(() => {})
  }

  /** From here on this demo makes the match, and no other one does. */
  linkMatch(id: string, matchId: string): void {
    this.#db.prepare('UPDATE demos SET match_id = NULL WHERE match_id = ? AND id <> ?').run(matchId, id)
    this.#set(id, { match_id: matchId })
  }

  /** The demos still in line see their place move when another one starts or ends. */
  tellWaiting(): void {
    for (const id of this.#jobs.waiting(DEMO_JOB)) {
      const owner = this.byId(id)?.player_id
      if (owner) this.#hub.tell(owner, 'demos')
    }
  }

  /** Tells players about uploads that broke off, and forgets what nobody came back for or needs any more. */
  async sweep(): Promise<void> {
    const quiet = this.#db
      .prepare<[string, string], { player_id: string }>(`SELECT DISTINCT player_id FROM demos WHERE state = 'uploading' AND changed_at BETWEEN ? AND ?`)
      .all(before(this.#clock, STOPPED_AFTER_MS + 2 * MINUTE), before(this.#clock, STOPPED_AFTER_MS))
    for (const { player_id } of quiet) this.#hub.tell(player_id, 'demos')

    const forgotten = this.#db
      .prepare<[string], DemoRow>(`SELECT * FROM demos WHERE state IN ('uploading', 'failed', 'rejected') AND changed_at < ?`)
      .all(before(this.#clock, KEPT_MS))
    for (const row of forgotten) await this.remove(row.player_id, row.id)
    for (const name of await readdir(this.#folder)) if (isId(name)) this.letFileGo(name)
  }

  // ---------------------------------------------------------------- inside

  /** Its plays are out or it was refused, and no work on it is left. A file without a demo is nobody's. */
  #isDoneWith(id: string): boolean {
    const state = this.byId(id)?.state
    return (state === undefined || state === 'ready' || state === 'rejected') && !this.#jobs.isOpen(id)
  }

  async #isWrong(row: DemoRow): Promise<boolean> {
    const game = gameOf(row.game_id)
    return !game || (await sniff(row.file_name, await this.#uploads.head(row.id, HEAD_BYTES), game)) === 'not-a-demo'
  }

  async #refuse(row: DemoRow, reason: NonNullable<DemoRow['refusal']>): Promise<void> {
    await this.#uploads.drop(row.id)
    this.settle(row, 'rejected', reason)
  }

  #close(row: DemoRow): Promise<void> {
    const underway = this.#closing.get(row.id)
    if (underway) return underway
    const closing = this.#complete(row).finally(() => this.#closing.delete(row.id))
    this.#closing.set(row.id, closing)
    return closing
  }

  /** Until its last step the file stays where uploads are, so one cut short here is closed by asking again. */
  async #complete(row: DemoRow): Promise<void> {
    const sha256 = await this.#uploads.digest(row.id)
    // Cancelled meanwhile.
    if (this.byId(row.id)?.state !== 'uploading') return
    this.#uploads.finish(row.id, this.file(row.id))
    const twin = this.#db
      .prepare(`SELECT 1 FROM demos WHERE player_id = ? AND sha256 = ? AND id <> ? AND state IN ('processing', 'ready')`)
      .get(row.player_id, sha256, row.id)
    if (twin) {
      this.settle(row, 'rejected', 'already-here')
      return
    }
    this.#set(row.id, { sha256, state: 'processing' })
    this.#jobs.add(DEMO_JOB, row.id)
  }

  async #checkSpace(bytes: number): Promise<void> {
    const disk = await statfs(this.#config.dataDir)
    // Room for the file and its videos: one player's come to about its size, a whole team's with their montage to six times that.
    const needed = bytes * (this.#config.teamPlays ? 7 : 2)
    if (disk.bavail * disk.bsize - needed < this.#config.minFreeBytes) throw new Refusal(507, 'full')
  }

  #insert(playerId: string, gameId: string, file: NewDemo, state: DemoRow['state'], refusal: DemoRow['refusal'] = null): DemoRow {
    const now = this.#clock().toISOString()
    // A clock that runs ahead does not make a match of tomorrow.
    const changed = file.modifiedAt ? new Date(file.modifiedAt).toISOString() : now
    const row: DemoRow = {
      id: newId(),
      player_id: playerId,
      game_id: gameId,
      file_name: file.fileName,
      size_bytes: file.sizeBytes,
      received_bytes: 0,
      sha256: null,
      file_date: changed < now ? changed : now,
      state,
      refusal,
      match_id: null,
      added_at: now,
      changed_at: now,
    }
    this.#db
      .prepare(
        `INSERT INTO demos (id, player_id, game_id, file_name, size_bytes, received_bytes, sha256, file_date, state, refusal, match_id, added_at, changed_at)
         VALUES (@id, @player_id, @game_id, @file_name, @size_bytes, @received_bytes, @sha256, @file_date, @state, @refusal, @match_id, @added_at, @changed_at)`,
      )
      .run(row)
    return row
  }

  #set(id: string, change: Partial<DemoRow>): void {
    const columns = Object.keys(change)
      .map((name) => `${name} = @${name}`)
      .join(', ')
    this.#db.prepare(`UPDATE demos SET ${columns}, changed_at = @now WHERE id = @id`).run({ ...change, id, now: this.#clock().toISOString() })
  }

  #own(playerId: string, id: string): DemoRow {
    const row = this.byId(id)
    if (row?.player_id !== playerId) throw notFound()
    return row
  }

  #place(id: string): Upload {
    const row = this.byId(id)
    if (!row) throw notFound()
    return { demo: this.#toDemo(row), received: row.received_bytes }
  }

  #toDemo(row: DemoRow): Demo {
    const match = row.match_id
      ? this.#db
          .prepare<[string], { game_id: string; map_id: string; source_id: string; us: number; them: number }>(
            'SELECT game_id, map_id, source_id, us, them FROM matches WHERE id = ?',
          )
          .get(row.match_id)
      : undefined
    return {
      id: row.id,
      fileName: row.file_name,
      sizeBytes: row.size_bytes,
      addedAt: row.added_at,
      ...(match ? { match: { gameId: match.game_id, mapId: match.map_id, sourceId: match.source_id, score: { us: match.us, them: match.them } } } : {}),
      status: this.#status(row),
    }
  }

  #status(row: DemoRow): DemoStatus {
    switch (row.state) {
      case 'uploading': {
        const progress = row.received_bytes / row.size_bytes
        return row.changed_at < before(this.#clock, STOPPED_AFTER_MS) ? { kind: 'stopped', progress } : { kind: 'uploading', progress }
      }
      case 'processing': {
        const job = this.#jobs.about(row.id)
        if (job?.state !== 'running') return { kind: 'waiting', ahead: job ? this.#jobs.ahead(job) : 0 }
        return job.step ? (JSON.parse(job.step) as DemoStatus) : { kind: 'finding' }
      }
      case 'rejected':
        return { kind: 'rejected', reason: row.refusal ?? 'not-a-demo' }
      case 'failed':
        return { kind: 'failed' }
      case 'ready':
        return { kind: 'ready', matchId: row.match_id ?? '' }
    }
  }
}

/** The name as the player sees it in their list: no folders, no control characters. */
function cleanFileName(name: string): string {
  const base = name.split(/[\\/]/).at(-1) ?? ''
  return base.replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu, '').trim().slice(-200) || 'demo'
}
