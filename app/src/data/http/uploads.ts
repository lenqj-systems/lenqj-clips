import type { Demo, DemoStatus } from '../../domain/types'
import { isRefused } from '../refused'
import type { Client } from './client'

const MB = 1024 * 1024
/** The first part tells how fast the line is; the ones after it take about a second each. */
const FIRST_PART = MB
const LARGEST_PART = 32 * MB
const PART_TAKES_MS = 1_000
/** A part may take this long before the line counts as dead. The last one includes the server checking the whole file. */
const PATIENCE_MS = 120_000
/** Waits between tries, about two minutes in all. After them the upload counts as stopped. */
const WAITS_MS = [0, 1_000, 2_000, 4_000, 8_000, 15_000, 30_000, 30_000, 30_000] as const

/** An upload's place, as the server answers: the demo, and how much of its file it has. */
interface Upload {
  demo: Demo
  received: number
}

interface Sending {
  readonly id: string
  readonly file: File
  readonly stop: AbortController
  received: number
  state: 'queued' | 'sending' | 'stopped'
}

/**
 * Sends demos to the server, one at a time and in parts, so the first one gets its plays soonest and a
 * broken line costs a part and not the file. It keeps trying by itself, and carries on when the
 * connection comes back.
 */
export class Uploads {
  readonly #client: Client
  /** The list of demos changed on the server's side, or only how far this browser got with one. */
  readonly #changed: (what: 'list' | 'progress') => void
  readonly #sending = new Map<string, Sending>()
  #running = false
  #wake: (() => void) | undefined

  constructor(client: Client, changed: (what: 'list' | 'progress') => void) {
    this.#client = client
    this.#changed = changed
    window.addEventListener('online', () => this.resume())
  }

  /** Names the file to the server, which knows whether part of it is there already, and puts it in line. */
  async add(file: File): Promise<Demo> {
    const { demo, received } = await this.#client.ask<Upload>('/api/demos', {
      method: 'POST',
      body: { fileName: file.name, sizeBytes: file.size, modifiedAt: new Date(file.lastModified).toISOString() },
    })
    if (demo.status.kind === 'uploading' && !this.#isUnderway(demo.id)) {
      this.#sending.set(demo.id, { id: demo.id, file, stop: new AbortController(), received, state: 'queued' })
      void this.#run()
    }
    this.#changed('list')
    return demo
  }

  cancel(id: string): void {
    this.#sending.get(id)?.stop.abort()
    this.#sending.delete(id)
    this.#guardLeaving()
  }

  /** The server is there again: stops waiting, and carries on with the uploads that had stopped. */
  resume(): void {
    for (const upload of this.#sending.values()) if (upload.state === 'stopped') upload.state = 'queued'
    this.#wake?.()
    void this.#run()
  }

  cancelAll(): void {
    for (const id of [...this.#sending.keys()]) this.cancel(id)
  }

  /** The server's list, with this browser's own uploads where they really are. */
  withProgress(demos: readonly Demo[]): readonly Demo[] {
    return demos.map((demo) => {
      const mine = this.#sending.get(demo.id)
      const uploading = demo.status.kind === 'uploading' || demo.status.kind === 'stopped'
      return mine && uploading ? { ...demo, status: statusOf(mine) } : demo
    })
  }

  // ---------------------------------------------------------------- inside

  #isUnderway(id: string): boolean {
    const known = this.#sending.get(id)
    return known !== undefined && known.state !== 'stopped'
  }

  async #run(): Promise<void> {
    if (this.#running) return
    this.#running = true
    this.#guardLeaving()
    for (;;) {
      const next = [...this.#sending.values()].find((upload) => upload.state === 'queued')
      if (!next) break
      await this.#send(next)
    }
    this.#running = false
    this.#guardLeaving()
  }

  async #send(upload: Sending): Promise<void> {
    upload.state = 'sending'
    this.#changed('progress')
    let size = FIRST_PART
    let largest = LARGEST_PART
    let misses = 0

    for (;;) {
      const from = upload.received
      const started = performance.now()
      try {
        const { demo, received } = await this.#client.ask<Upload>(`/api/demos/${upload.id}/file?offset=${from}`, {
          method: 'PUT',
          body: upload.file.slice(from, from + size),
          signal: upload.stop.signal,
          patienceMs: PATIENCE_MS,
        })
        upload.received = received
        misses = 0
        // Whole, or refused: from here on the server's word is the one that counts.
        if (demo.status.kind !== 'uploading') break
        size = nextSize(size, performance.now() - started, largest)
        this.#changed('progress')
      } catch (error) {
        if (upload.stop.signal.aborted) return
        const again = isRefused(error, 'unreachable', 'broken', 'too-fast', 'wrong-offset', 'broken-off', 'part-too-big')
        // Cancelled on another page, or signed out: there is nothing left to send to.
        if (!again) break
        // The server says how much it has; the next part starts there.
        if (typeof error.details.received === 'number') upload.received = error.details.received
        if (typeof error.details.maxPart === 'number') size = largest = error.details.maxPart

        const wait = WAITS_MS[misses]
        misses += 1
        if (wait === undefined) {
          upload.state = 'stopped'
          this.#changed('progress')
          return
        }
        await this.#pause(wait)
        if (upload.stop.signal.aborted) return
      }
    }
    this.#sending.delete(upload.id)
    this.#changed('list')
  }

  /** Waits, or less: a connection that comes back ends it. */
  #pause(ms: number): Promise<void> {
    return new Promise((resolve) => {
      const done = () => {
        window.clearTimeout(timer)
        this.#wake = undefined
        resolve()
      }
      const timer = window.setTimeout(done, ms)
      this.#wake = done
    })
  }

  /** While a file is on its way, the browser asks before the page closes. */
  #guardLeaving(): void {
    const busy = [...this.#sending.values()].some((upload) => upload.state !== 'stopped')
    window.removeEventListener('beforeunload', askFirst)
    if (busy) window.addEventListener('beforeunload', askFirst)
  }
}

function askFirst(event: BeforeUnloadEvent): void {
  event.preventDefault()
}

function statusOf({ state, received, file }: Sending): DemoStatus {
  if (state === 'queued') return { kind: 'queued' }
  return { kind: state === 'stopped' ? 'stopped' : 'uploading', progress: received / file.size }
}

/** A part that took a second is the right size; the next one grows or shrinks towards that, at most twofold. */
function nextSize(size: number, tookMs: number, largest: number): number {
  const ideal = size * (PART_TAKES_MS / Math.max(1, tookMs))
  return Math.round(Math.min(largest, Math.max(FIRST_PART, Math.min(2 * size, Math.max(size / 2, ideal)))))
}
