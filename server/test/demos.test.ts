import { execFileSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync, truncateSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { setTimeout as wait } from 'node:timers/promises'
import { gzipSync, zstdCompressSync } from 'node:zlib'
import { describe, expect, it } from 'vitest'
import type { Demo } from '../src/contract.ts'
import { HOUR, MINUTE, DAY } from '../src/lib/clock.ts'
import { demoFile, FROSTBYTE, startServer, ZYR0 } from './server.ts'

async function signedIn(env?: Record<string, string>) {
  const server = startServer(env)
  const browser = server.browser()
  await browser.signIn(FROSTBYTE, 'frostbyte')
  const list = () => browser.get<Demo[]>('/api/demos')
  return { server, browser, list }
}

async function begin(browser: Awaited<ReturnType<typeof signedIn>>['browser'], file: { fileName: string; sizeBytes: number }) {
  const response = await browser.send('POST', '/api/demos', file)
  return { status: response.status, answer: (await response.json()) as { demo: Demo; received: number } }
}

describe('uploading a demo', () => {
  it('goes up in parts, and then in line', async () => {
    const { browser, list } = await signedIn()
    const file = demoFile(300)
    const { answer } = await begin(browser, { fileName: 'mirage.dem', sizeBytes: 300 })
    expect(answer).toMatchObject({ received: 0, demo: { fileName: 'mirage.dem', sizeBytes: 300, status: { kind: 'uploading', progress: 0 } } })

    const first = await browser.send('PUT', `/api/demos/${answer.demo.id}/file?offset=0`, file.subarray(0, 120))
    expect(await first.json()).toMatchObject({ received: 120, demo: { status: { kind: 'uploading', progress: 0.4 } } })
    const last = await browser.send('PUT', `/api/demos/${answer.demo.id}/file?offset=120`, file.subarray(120))
    expect(await last.json()).toMatchObject({ received: 300, demo: { status: { kind: 'waiting', ahead: 0 } } })
    expect(await list()).toHaveLength(1)
  })

  it('goes on from where it broke off when the same file is added again', async () => {
    const { server, browser } = await signedIn()
    const file = demoFile(300)
    const { answer } = await begin(browser, { fileName: 'mirage.dem', sizeBytes: 300 })
    await browser.send('PUT', `/api/demos/${answer.demo.id}/file?offset=0`, file.subarray(0, 100))
    server.pass(HOUR)
    expect(await browser.get<Demo[]>('/api/demos')).toMatchObject([{ status: { kind: 'stopped', progress: 1 / 3 } }])

    const again = await begin(browser, { fileName: 'mirage.dem', sizeBytes: 300 })
    expect(again.answer).toMatchObject({ received: 100, demo: { id: answer.demo.id, status: { kind: 'uploading' } } })
    const rest = await browser.send('PUT', `/api/demos/${answer.demo.id}/file?offset=100`, file.subarray(100))
    expect(await rest.json()).toMatchObject({ demo: { status: { kind: 'waiting' } } })
  })

  it('closes a file that came in whole just before the server stopped, however often it is asked', async () => {
    const { server, browser, list } = await signedIn()
    const { answer } = await begin(browser, { fileName: 'mirage.dem', sizeBytes: 300 })
    // Every byte is on the disk, and nobody heard of it.
    writeFileSync(path.join(server.dataDir, 'uploads', answer.demo.id), demoFile(300))

    const again = await begin(browser, { fileName: 'mirage.dem', sizeBytes: 300 })
    expect(again.answer).toMatchObject({ received: 300, demo: { id: answer.demo.id, status: { kind: 'uploading' } } })
    const close = () => browser.send('PUT', `/api/demos/${answer.demo.id}/file?offset=300`, new Uint8Array())
    await Promise.all([close(), close(), close()])
    expect(await list()).toMatchObject([{ id: answer.demo.id, status: { kind: 'waiting', ahead: 0 } }])
    expect(readFileSync(path.join(server.dataDir, 'demos', answer.demo.id))).toHaveLength(300)

    const worker = server.worker()
    expect((await worker.claim())?.demo.id).toBe(answer.demo.id)
    expect(await worker.claim()).toBeUndefined()
  })

  it('lets a file go that is cancelled while the server closes it', async () => {
    const { server, browser, list } = await signedIn()
    // Big enough for reading all of it to take a moment.
    const sizeBytes = 200 * 1024 * 1024
    const { answer } = await begin(browser, { fileName: 'mirage.dem', sizeBytes })
    const partial = path.join(server.dataDir, 'uploads', answer.demo.id)
    writeFileSync(partial, demoFile(300))
    truncateSync(partial, sizeBytes)

    const closing = browser.send('PUT', `/api/demos/${answer.demo.id}/file?offset=${sizeBytes}`, new Uint8Array())
    await wait(20)
    expect((await browser.send('DELETE', `/api/demos/${answer.demo.id}`)).status).toBe(204)
    await closing
    expect(await list()).toEqual([])
    expect(existsSync(partial)).toBe(false)
    expect(existsSync(path.join(server.dataDir, 'demos', answer.demo.id))).toBe(false)
    expect(await server.worker().claim()).toBeUndefined()
  })

  it('says where to go on when a part does not fit', async () => {
    const { browser } = await signedIn()
    const file = demoFile(300)
    const { answer } = await begin(browser, { fileName: 'mirage.dem', sizeBytes: 300 })
    await browser.send('PUT', `/api/demos/${answer.demo.id}/file?offset=0`, file.subarray(0, 100))
    const wrong = await browser.send('PUT', `/api/demos/${answer.demo.id}/file?offset=50`, file.subarray(50))
    expect(wrong.status).toBe(409)
    expect(await wrong.json()).toEqual({ error: { code: 'wrong-offset', received: 100 } })
  })

  it('takes no more than the file was said to be', async () => {
    const { browser } = await signedIn()
    const { answer } = await begin(browser, { fileName: 'mirage.dem', sizeBytes: 100 })
    const response = await browser.send('PUT', `/api/demos/${answer.demo.id}/file?offset=0`, demoFile(300))
    expect(response.status).toBe(413)
  })

  it('keeps a file of the wrong kind on the list, so the player sees why', async () => {
    const { browser, list } = await signedIn()
    const { status, answer } = await begin(browser, { fileName: 'holiday.mp4', sizeBytes: 300 })
    expect(status).toBe(201)
    expect(answer.demo.status).toEqual({ kind: 'rejected', reason: 'not-a-demo' })
    expect((await browser.send('DELETE', `/api/demos/${answer.demo.id}`)).status).toBe(204)
    expect(await list()).toEqual([])
  })

  it('stops a file that only has a demo’s name with the first part', async () => {
    const { browser, server } = await signedIn()
    const { answer } = await begin(browser, { fileName: 'fake.dem', sizeBytes: 100_000 })
    const response = await browser.send('PUT', `/api/demos/${answer.demo.id}/file?offset=0`, Buffer.alloc(1000, 1))
    expect(await response.json()).toMatchObject({ demo: { status: { kind: 'rejected', reason: 'not-a-demo' } } })
    expect(existsSync(path.join(server.dataDir, 'uploads', answer.demo.id))).toBe(false)
  })

  it('tells the player when they already have that demo', async () => {
    const { browser } = await signedIn()
    const file = demoFile()
    expect((await browser.upload(file, 'one.dem')).demo.status.kind).toBe('waiting')
    expect((await browser.upload(file, 'two.dem')).demo.status).toEqual({ kind: 'rejected', reason: 'already-here' })
  })

  it('sets limits: the size of one, and how many at once', async () => {
    const { browser } = await signedIn({ MAX_DEMO_MB: '1', DEMOS_AT_ONCE: '2' })
    const big = await browser.send('POST', '/api/demos', { fileName: 'big.dem', sizeBytes: 1_000_001 })
    expect([big.status, await big.json()]).toEqual([413, { error: { code: 'demo-too-big', maxBytes: 1_000_000 } }])
    await browser.upload(demoFile(), 'a.dem')
    await browser.upload(demoFile(), 'b.dem')
    const third = await browser.send('POST', '/api/demos', { fileName: 'c.dem', sizeBytes: 100 })
    expect([third.status, await third.json()]).toEqual([429, { error: { code: 'too-many-demos', limit: 2 } }])
  })

  it('refuses a demo there is no room for', async () => {
    const { browser } = await signedIn({ MIN_FREE_GB: '10000000' })
    const response = await browser.send('POST', '/api/demos', { fileName: 'a.dem', sizeBytes: 100 })
    expect([response.status, await response.json()]).toEqual([507, { error: { code: 'full' } }])
  })

  it('is the player’s own business', async () => {
    const { server, browser } = await signedIn()
    const { answer } = await begin(browser, { fileName: 'mirage.dem', sizeBytes: 300 })
    const other = server.browser()
    await other.signIn(ZYR0, 'zyr0')
    expect(await other.get('/api/demos')).toEqual([])
    expect((await other.send('PUT', `/api/demos/${answer.demo.id}/file?offset=0`, demoFile(300))).status).toBe(404)
    expect((await other.send('DELETE', `/api/demos/${answer.demo.id}`)).status).toBe(404)
  })

  it('can be cancelled until the engine starts on it', async () => {
    const { server, browser, list } = await signedIn()
    const waiting = await browser.upload(demoFile())
    expect((await browser.send('DELETE', `/api/demos/${waiting.demo.id}`)).status).toBe(204)
    expect(await list()).toEqual([])
    expect(await server.worker().claim()).toBeUndefined()

    const started = await browser.upload(demoFile())
    await server.worker().claim()
    const late = await browser.send('DELETE', `/api/demos/${started.demo.id}`)
    expect([late.status, await late.json()]).toEqual([409, { error: { code: 'started' } }])
  })

  it('forgets an upload nobody came back to', async () => {
    const { server, browser, list } = await signedIn()
    const { answer } = await begin(browser, { fileName: 'mirage.dem', sizeBytes: 300 })
    await browser.send('PUT', `/api/demos/${answer.demo.id}/file?offset=0`, demoFile(300).subarray(0, 100))
    server.pass(8 * DAY)
    await server.services.sweep()
    expect(await list()).toEqual([])
    expect(existsSync(path.join(server.dataDir, 'uploads', answer.demo.id))).toBe(false)
  })

  it('shows how many are ahead in line', async () => {
    const { server, browser, list } = await signedIn()
    await browser.upload(demoFile(), 'first.dem')
    server.pass(MINUTE)
    await browser.upload(demoFile(), 'second.dem')
    // Newest first on the list, oldest first in line.
    expect((await list()).map((demo) => demo.status)).toEqual([
      { kind: 'waiting', ahead: 1 },
      { kind: 'waiting', ahead: 0 },
    ])
    await server.worker().claim()
    expect((await list()).map((demo) => demo.status)).toEqual([{ kind: 'waiting', ahead: 1 }, { kind: 'finding' }])
  })
})

describe('looking inside a packed demo', () => {
  const demo = demoFile(4000)
  const text = Buffer.alloc(4000, 'not a demo ')

  function zip(name: string, content: Buffer): Buffer {
    const folder = mkdtempSync(path.join(tmpdir(), 'lenqj-zip-'))
    writeFileSync(path.join(folder, name), content)
    const target = path.join(folder, 'out.zip')
    execFileSync('python3', ['-I', '-c', 'import sys, zipfile; z = zipfile.ZipFile(sys.argv[1], "w", zipfile.ZIP_DEFLATED); z.write(sys.argv[2], sys.argv[3])', target, path.join(folder, name), name])
    const packed = execFileSync('cat', [target])
    rmSync(folder, { recursive: true, force: true })
    return packed
  }

  it.each([
    ['a.dem', demo, 'waiting'],
    ['a.DEM', demo, 'waiting'],
    ['a.dem.gz', gzipSync(demo), 'waiting'],
    ['a.dem.zst', zstdCompressSync(demo), 'waiting'],
    ['a.zip', zip('a.dem', demo), 'waiting'],
    // Only the engine can open these: it decides.
    ['a.dem.bz2', Buffer.concat([Buffer.from('BZh9'), demo]), 'waiting'],
    ['a.dem.gz', gzipSync(text), 'rejected'],
    ['a.dem.gz', demo, 'rejected'],
    ['a.dem.zst', zstdCompressSync(text), 'rejected'],
    ['a.zip', zip('a.dem', text), 'rejected'],
    ['a.zip', demo, 'rejected'],
    ['a.dem.bz2', demo, 'rejected'],
    ['a.dem', Buffer.from('HL2DEMO\0 an old CS:GO demo'), 'rejected'],
    ['a.rar', demo, 'rejected'],
  ])('%s', async (fileName, file, expected) => {
    const { browser } = await signedIn()
    expect((await browser.upload(file, fileName)).demo.status.kind).toBe(expected)
  })
})
