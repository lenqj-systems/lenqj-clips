import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Demo, DemoStatus } from '../../domain/types'
import { GONE, No, PretendServer, type Asked } from '../../test/pretendServer'
import { Client } from './client'
import { Uploads } from './uploads'

const MB = 1024 * 1024

/** The server's side of an upload: it keeps what arrives, and says how much it has. */
class Shelf {
  readonly server = new PretendServer()
  readonly has = new Map<string, number>()
  readonly sizes = new Map<string, number>()
  /** The parts it kept, in order. */
  readonly parts: { id: string; offset: number; size: number }[] = []
  /** Something in the way of a part: what it answers instead, or a promise to wait for. */
  inTheWay: ((id: string) => unknown) | undefined

  constructor() {
    this.server.on('POST /api/demos', ({ body }: Asked) => {
      const { fileName, sizeBytes } = body as { fileName: string; sizeBytes: number }
      this.sizes.set(fileName, sizeBytes)
      if (!this.has.has(fileName)) this.has.set(fileName, 0)
      this.server.on(`PUT /api/demos/${fileName}/file`, async ({ query, body: part }: Asked) => {
        return (await this.inTheWay?.(fileName)) ?? this.#take(fileName, Number(query.get('offset')), part as Blob)
      })
      return { demo: this.demo(fileName), received: this.has.get(fileName) }
    })
  }

  demo(id: string): Demo {
    const size = this.sizes.get(id) ?? 0
    const has = this.has.get(id) ?? 0
    const status: DemoStatus = has < size ? { kind: 'uploading', progress: has / size } : { kind: 'waiting', ahead: 0 }
    return { id, fileName: id, sizeBytes: size, addedAt: '2026-12-22T10:00:00.000Z', status }
  }

  #take(id: string, offset: number, part: Blob) {
    const received = this.has.get(id) ?? 0
    if (offset !== received) return new No(409, 'wrong-offset', { received })
    this.parts.push({ id, offset, size: part.size })
    this.has.set(id, received + part.size)
    return { demo: this.demo(id), received: received + part.size }
  }
}

const file = (name: string, size: number) => new File([new Uint8Array(size)], name)
const settle = (ms = 0) => vi.advanceTimersByTimeAsync(ms)

describe('sending demos', () => {
  beforeEach(() => void vi.useFakeTimers())
  afterEach(() => void vi.useRealTimers())

  it('sends a file in parts that grow with the line, one demo after another', async () => {
    const shelf = new Shelf()
    const changed = vi.fn()
    const uploads = new Uploads(new Client(() => {}), changed)
    const first = await uploads.add(file('one.dem', 5 * MB))
    expect(first.status.kind).toBe('uploading')
    await uploads.add(file('two.dem', MB / 2))
    await settle()
    expect(shelf.parts).toEqual([
      { id: 'one.dem', offset: 0, size: MB },
      { id: 'one.dem', offset: MB, size: 2 * MB },
      { id: 'one.dem', offset: 3 * MB, size: 2 * MB },
      { id: 'two.dem', offset: 0, size: MB / 2 },
    ])
    expect(changed).toHaveBeenCalledWith('progress')
    expect(changed).toHaveBeenLastCalledWith('list')
  })

  it('carries on from what the server already has', async () => {
    const shelf = new Shelf()
    shelf.has.set('one.dem', 2 * MB)
    await new Uploads(new Client(() => {}), () => {}).add(file('one.dem', 3 * MB))
    await settle()
    expect(shelf.parts).toEqual([{ id: 'one.dem', offset: 2 * MB, size: MB }])
  })

  it('finishes one whose last part arrived but whose answer was lost', async () => {
    const shelf = new Shelf()
    shelf.has.set('one.dem', 3 * MB)
    shelf.sizes.set('one.dem', 3 * MB)
    const uploads = new Uploads(new Client(() => {}), () => {})
    expect((await uploads.add(file('one.dem', 3 * MB))).status.kind).toBe('waiting')
    await settle()
    expect(shelf.parts).toEqual([])
  })

  it('takes the server’s word when the two do not agree on the place', async () => {
    const shelf = new Shelf()
    // The line broke in the middle of the first part: half of it is there.
    shelf.inTheWay = (id) => {
      shelf.inTheWay = undefined
      shelf.has.set(id, MB / 2)
      return new No(400, 'broken-off', { received: MB / 2 })
    }
    await new Uploads(new Client(() => {}), () => {}).add(file('one.dem', 4 * MB))
    await settle()
    expect(shelf.parts[0]?.offset).toBe(MB / 2)
    expect(shelf.has.get('one.dem')).toBe(4 * MB)
  })

  it('keeps trying on a broken line, says it stopped after two minutes, and carries on once there is a line', async () => {
    const shelf = new Shelf()
    const uploads = new Uploads(new Client(() => {}), () => {})
    shelf.inTheWay = () => GONE
    const demo = await uploads.add(file('one.dem', 2 * MB))
    await settle(60_000)
    expect(uploads.withProgress([demo])[0]?.status.kind).toBe('uploading')
    await settle(60_000)
    expect(uploads.withProgress([demo])[0]?.status).toEqual({ kind: 'stopped', progress: 0 })

    shelf.inTheWay = undefined
    window.dispatchEvent(new Event('online'))
    await settle()
    expect(shelf.has.get('one.dem')).toBe(2 * MB)
  })

  it('starts a stopped one again when the player adds the file again', async () => {
    const shelf = new Shelf()
    const uploads = new Uploads(new Client(() => {}), () => {})
    shelf.inTheWay = () => GONE
    await uploads.add(file('one.dem', MB))
    await settle(120_000)
    shelf.inTheWay = undefined
    await uploads.add(file('one.dem', MB))
    await settle()
    expect(shelf.has.get('one.dem')).toBe(MB)
  })

  it('has this browser’s own place for its uploads, and the server’s for the rest', async () => {
    const shelf = new Shelf()
    const uploads = new Uploads(new Client(() => {}), () => {})
    shelf.inTheWay = () => new Promise(() => {})
    await uploads.add(file('one.dem', 2 * MB))
    await uploads.add(file('two.dem', MB))
    await settle()
    const other: Demo = { ...shelf.demo('one.dem'), id: 'elsewhere', status: { kind: 'uploading', progress: 0.4 } }
    const [one, two, three] = uploads.withProgress([shelf.demo('one.dem'), shelf.demo('two.dem'), other])
    expect(one?.status.kind).toBe('uploading')
    expect(two?.status).toEqual({ kind: 'queued' })
    expect(three?.status).toEqual({ kind: 'uploading', progress: 0.4 })
  })

  it('stops at once when cancelled, and moves on to the next', async () => {
    const shelf = new Shelf()
    const uploads = new Uploads(new Client(() => {}), () => {})
    let arrive = () => {}
    shelf.inTheWay = (id) => (id === 'one.dem' ? new Promise<void>((done) => (arrive = done)) : undefined)
    await uploads.add(file('one.dem', 9 * MB))
    await uploads.add(file('two.dem', MB))
    uploads.cancel('one.dem')
    arrive()
    await settle()
    expect(shelf.parts.filter((part) => part.id === 'one.dem')).toHaveLength(1)
    expect(shelf.has.get('two.dem')).toBe(MB)
  })
})
