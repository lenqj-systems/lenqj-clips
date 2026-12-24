import type { Store } from '../store/database.ts'
import { before, MINUTE, type Clock } from '../lib/clock.ts'
import { newId, newSecret } from '../lib/ids.ts'

export type JobState = 'queued' | 'running' | 'done' | 'failed'

export interface JobRow {
  id: string
  kind: string
  subject_id: string
  state: JobState
  attempt: number
  lease: string | null
  lease_until: string | null
  worker: string | null
  step: string | null
  error: string | null
  created_at: string
  changed_at: string
}

/** A worker that says nothing for this long has lost its job. It is told to speak every HEARTBEAT_SEC. */
export const LEASE_MS = 3 * MINUTE
export const HEARTBEAT_SEC = 20
/** A job that failed this many times is given up. */
export const MAX_ATTEMPTS = 3

/**
 * The line of work waiting for a machine. It knows nothing about the work itself: a kind names it and a
 * subject says what it is about, so a new sort of work (rendering an edit, say) is a new kind.
 */
export class Jobs {
  readonly #db: Store
  readonly #clock: Clock

  constructor(db: Store, clock: Clock) {
    this.#db = db
    this.#clock = clock
  }

  add(kind: string, subjectId: string): JobRow {
    const now = this.#now()
    const id = newId()
    this.#db
      .prepare(`INSERT INTO jobs (id, kind, subject_id, state, created_at, changed_at) VALUES (?, ?, ?, 'queued', ?, ?)`)
      .run(id, kind, subjectId, now, now)
    return this.byId(id) as JobRow
  }

  byId(id: string): JobRow | undefined {
    return this.#db.prepare<[string], JobRow>('SELECT * FROM jobs WHERE id = ?').get(id)
  }

  /** The newest job about this subject. */
  about(subjectId: string): JobRow | undefined {
    return this.#db.prepare<[string], JobRow>('SELECT * FROM jobs WHERE subject_id = ? ORDER BY created_at DESC, rowid DESC LIMIT 1').get(subjectId)
  }

  /** Whether there is still work to do on this subject, underway or in line. */
  isOpen(subjectId: string): boolean {
    return this.#db.prepare(`SELECT 1 FROM jobs WHERE subject_id = ? AND state IN ('queued', 'running')`).get(subjectId) !== undefined
  }

  /** Gives the oldest waiting job of this kind to a worker, or nothing when the line is empty. */
  claim(kind: string, worker: string): JobRow | undefined {
    return this.#db
      .prepare<unknown[], JobRow>(
        `UPDATE jobs SET state = 'running', attempt = attempt + 1, lease = ?, lease_until = ?, worker = ?, step = NULL, changed_at = ?
         WHERE id = (SELECT id FROM jobs WHERE state = 'queued' AND kind = ? ORDER BY created_at, rowid LIMIT 1)
         RETURNING *`,
      )
      .get(newSecret(), this.#leaseEnd(), worker, this.#now(), kind)
  }

  /** The job, as long as this claim on it still stands. */
  held(id: string, lease: string): JobRow | undefined {
    return this.#db.prepare<[string, string], JobRow>(`SELECT * FROM jobs WHERE id = ? AND lease = ? AND state = 'running'`).get(id, lease)
  }

  /** The worker is alive, and maybe further along. */
  beat(id: string, step?: string): void {
    this.#db
      .prepare('UPDATE jobs SET lease_until = ?, step = coalesce(?, step), changed_at = ? WHERE id = ?')
      .run(this.#leaseEnd(), step ?? null, this.#now(), id)
  }

  finish(id: string): void {
    this.#close(id, 'done', null)
  }

  /** Puts the job back in line, or gives it up when it has failed too often or trying again cannot help. */
  fail(id: string, error: string, again: boolean): JobState {
    const attempts = this.byId(id)?.attempt ?? MAX_ATTEMPTS
    const state = again && attempts < MAX_ATTEMPTS ? 'queued' : 'failed'
    this.#close(id, state, error)
    return state
  }

  /** The worker stops, with nothing wrong: the job goes back to its place in line, and the try does not count. */
  release(id: string): void {
    this.#close(id, 'queued', null)
    this.#db.prepare('UPDATE jobs SET attempt = attempt - 1 WHERE id = ?').run(id)
  }

  /** Takes the jobs about a subject out of the line, whatever their state. */
  drop(subjectId: string): void {
    this.#db.prepare('DELETE FROM jobs WHERE subject_id = ?').run(subjectId)
  }

  /** How many jobs of the same kind go before this one. */
  ahead(job: JobRow): number {
    return (
      this.#db
        .prepare<[string, string, string, string], { n: number }>(
          `SELECT count(*) AS n FROM jobs WHERE kind = ? AND (state = 'running' OR (state = 'queued'
             AND (created_at < ? OR (created_at = ? AND rowid < (SELECT rowid FROM jobs WHERE id = ?)))))`,
        )
        .get(job.kind, job.created_at, job.created_at, job.id)?.n ?? 0
    )
  }

  /** The subjects of the jobs still waiting: their place in line moves when another job starts or ends. */
  waiting(kind: string): string[] {
    return this.#db
      .prepare<[string], { subject_id: string }>(`SELECT subject_id FROM jobs WHERE state = 'queued' AND kind = ?`)
      .all(kind)
      .map((row) => row.subject_id)
  }

  /** The running jobs whose worker went silent. */
  silent(): JobRow[] {
    return this.#db.prepare<[string], JobRow>(`SELECT * FROM jobs WHERE state = 'running' AND lease_until < ?`).all(this.#now())
  }

  #close(id: string, state: JobState, error: string | null): void {
    this.#db
      .prepare('UPDATE jobs SET state = ?, error = ?, lease = NULL, lease_until = NULL, step = NULL, changed_at = ? WHERE id = ?')
      .run(state, error, this.#now(), id)
  }

  #now(): string {
    return this.#clock().toISOString()
  }

  #leaseEnd(): string {
    return before(this.#clock, -LEASE_MS)
  }
}
