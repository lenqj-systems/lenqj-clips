import { createHash } from 'node:crypto'
import { createReadStream, createWriteStream, mkdirSync, renameSync } from 'node:fs'
import { open, readdir, rm, stat } from 'node:fs/promises'
import path from 'node:path'
import { Readable, Transform } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import type { ReadableStream as NodeReadableStream } from 'node:stream/web'
import { Refusal } from './refusal.ts'

/** The most one request may carry: proxies and tunnels often stop at 100 MB. */
export const MAX_PART = 32 * 1024 * 1024

/**
 * Files that arrive in parts, so a dropped connection costs one part and not the whole upload. The file on
 * disk is the record of how much is here: whatever was written before a break is kept.
 */
export class PartialFiles {
  readonly folder: string
  readonly #writers = new Map<string, { stop: AbortController; done: Promise<unknown> }>()

  constructor(folder: string) {
    this.folder = folder
    mkdirSync(folder, { recursive: true })
  }

  /** How much of the file is here. */
  async size(name: string): Promise<number> {
    const file = await stat(this.#path(name)).catch(() => undefined)
    return file?.size ?? 0
  }

  /**
   * Adds the part that starts at `offset` to a file that will be `total` bytes, and says how much is here
   * now. A part that starts anywhere else is refused with the right place, so the sender can carry on from it.
   */
  async write(name: string, offset: number, body: ReadableStream<Uint8Array>, total: number): Promise<number> {
    // The sender's last connection may have died without a word: the new one takes over from it.
    for (let writer = this.#writers.get(name); writer; writer = this.#writers.get(name)) {
      writer.stop.abort()
      await writer.done
    }
    const stop = new AbortController()
    const writing = this.#append(name, offset, body, total, stop.signal)
    const writer = { stop, done: writing.catch(() => {}) }
    this.#writers.set(name, writer)
    try {
      return await writing
    } finally {
      if (this.#writers.get(name) === writer) this.#writers.delete(name)
    }
  }

  /** The first bytes of the file. */
  async head(name: string, length: number): Promise<Buffer> {
    const file = await open(this.#path(name), 'r')
    try {
      const { buffer, bytesRead } = await file.read(Buffer.alloc(length), 0, length, 0)
      return buffer.subarray(0, bytesRead)
    } finally {
      await file.close()
    }
  }

  /** The SHA-256 of what is here. */
  async digest(name: string): Promise<string> {
    const hash = createHash('sha256')
    await pipeline(createReadStream(this.#path(name)), hash)
    return hash.digest('hex')
  }

  /** Hands over a finished file by moving it to where it stays. At once, so its record can change in the same step. */
  finish(name: string, target: string): void {
    mkdirSync(path.dirname(target), { recursive: true })
    renameSync(this.#path(name), target)
  }

  async drop(name: string): Promise<void> {
    const writer = this.#writers.get(name)
    writer?.stop.abort()
    await writer?.done
    await rm(this.#path(name), { force: true })
  }

  /** Deletes what nobody has added to since `before`, and says which files those were. */
  async sweep(before: Date): Promise<string[]> {
    const stale: string[] = []
    for (const name of await readdir(this.folder)) {
      const file = await stat(this.#path(name)).catch(() => undefined)
      if (!file || file.mtime >= before || this.#writers.has(name)) continue
      await rm(this.#path(name), { force: true })
      stale.push(name)
    }
    return stale
  }

  async #append(name: string, offset: number, body: ReadableStream<Uint8Array>, total: number, stop: AbortSignal): Promise<number> {
    const here = await this.size(name)
    if (offset !== here) throw new Refusal(409, 'wrong-offset', { received: here })
    let room = Math.min(MAX_PART, total - here)
    const limit = new Transform({
      transform(chunk: Buffer, _encoding, done) {
        room -= chunk.length
        if (room < 0) done(new Refusal(413, 'part-too-big', { maxPart: MAX_PART }))
        else done(null, chunk)
      },
    })
    // The DOM's and Node's stream types describe the same object.
    const source = Readable.fromWeb(body as unknown as NodeReadableStream<Uint8Array>)
    try {
      await pipeline(source, limit, createWriteStream(this.#path(name), { flags: 'a' }), { signal: stop })
    } catch (error) {
      if (error instanceof Refusal) throw error
      const code = (error as NodeJS.ErrnoException).code
      if (code === 'ENOSPC') throw new Refusal(507, 'full')
      // The sender went away mid-part. What came is kept, and the next part starts there.
      throw new Refusal(400, 'broken-off', { received: await this.size(name) })
    }
    return this.size(name)
  }

  #path(name: string): string {
    return path.join(this.folder, name)
  }
}
