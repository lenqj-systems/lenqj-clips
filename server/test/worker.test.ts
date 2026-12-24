import { existsSync, readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import type { Demo, WireLibrary } from '../src/contract.ts'
import { MINUTE } from '../src/lib/clock.ts'
import { demoFile, facts, FROSTBYTE, startServer, ZYR0, type ClaimedJob } from './server.ts'

async function withDemo(file = demoFile(), fileName = 'match.dem', env: Record<string, string> = {}) {
  const server = startServer(env)
  const browser = server.browser()
  await browser.signIn(FROSTBYTE, 'frostbyte')
  const { demo } = await browser.upload(file, fileName)
  const worker = server.worker()
  const claim = async (): Promise<ClaimedJob> => {
    const job = await worker.claim()
    if (!job) throw new Error('there is no job to claim')
    return job
  }
  const demos = () => browser.get<Demo[]>('/api/demos')
  const library = () => browser.get<WireLibrary>('/api/library')
  return { server, browser, demo, worker, claim, demos, library, file }
}

describe('the engine’s side', () => {
  it('needs its password', async () => {
    const { server } = await withDemo()
    const response = await server.worker('a-guess').send('POST', '/jobs/claim', { worker: 'x' })
    expect([response.status, await response.json()]).toEqual([401, { error: { code: 'wrong-token' } }])
  })

  it('gets the oldest demo in line, whole or in parts', async () => {
    const { worker, claim, file, demo, server } = await withDemo(demoFile(300), 'g1_mirage.dem')
    const job = await claim()
    expect(job).toMatchObject({
      attempt: 1,
      lastAttempt: false,
      gameId: 'cs2',
      demo: { id: demo.id, fileName: 'g1_mirage.dem', sizeBytes: 300 },
      player: { steamId: FROSTBYTE, name: 'frostbyte' },
      videos: [],
    })
    expect(await worker.claim()).toBeUndefined()

    const whole = await worker.on(job, 'GET', '/demo')
    expect(Buffer.from(await whole.arrayBuffer()).equals(file)).toBe(true)
    const rest = await server.app.request(`/worker/jobs/${job.id}/demo`, {
      headers: { authorization: `Bearer ${server.config.workerToken}`, 'x-lease': job.lease, range: 'bytes=200-' },
    })
    expect(rest.status).toBe(206)
    expect(Buffer.from(await rest.arrayBuffer()).equals(file.subarray(200))).toBe(true)
    expect(demo.id).not.toBe(job.id)
  })

  it('gets the address to put on the videos, once the site has one that others can open', async () => {
    const said = async (address: string) => {
      const { claim } = await withDemo(demoFile(), 'match.dem', { PUBLIC_URL: address })
      return (await claim()).siteAddress
    }
    expect(await said('https://clips.lenqj.ro')).toBe('clips.lenqj.ro')
    expect(await said('https://clips.lenqj.ro:8443')).toBe('clips.lenqj.ro:8443')
    expect(await said('http://localhost:8787')).toBeUndefined()
  })

  it('knows the date of the demo’s file, never one from the future', async () => {
    const server = startServer()
    const browser = server.browser()
    await browser.signIn(FROSTBYTE, 'frostbyte')
    const dates = []
    for (const modifiedAt of ['2026-12-20T19:30:00Z', '2030-01-01T00:00:00Z', undefined]) {
      const file = demoFile()
      const { demo } = (await (await browser.send('POST', '/api/demos', { fileName: `${String(modifiedAt)}.dem`, sizeBytes: file.length, modifiedAt })).json()) as { demo: Demo }
      await browser.send('PUT', `/api/demos/${demo.id}/file?offset=0`, file)
      dates.push((await server.worker().claim())?.demo.date)
    }
    expect(dates).toEqual(['2026-12-20T19:30:00.000Z', '2026-12-22T12:00:00.000Z', '2026-12-22T12:00:00.000Z'])
  })

  it('shows the player each step, and each play as soon as it is ready', async () => {
    const { worker, claim, demos, library } = await withDemo()
    const job = await claim()
    expect((await demos())[0]?.status).toEqual({ kind: 'finding' })
    await worker.on(job, 'POST', '/progress', { step: { kind: 'finding', at: { round: 3, rounds: 20 } } })
    expect((await demos())[0]?.status).toEqual({ kind: 'finding', at: { round: 3, rounds: 20 } })

    expect(await (await worker.on(job, 'PUT', '/match', facts())).json()).toEqual({
      goOn: true,
      mapName: 'Inferno',
      videos: ['montage', 'r04_3k', 'r12_ace'].map((key) => ({ key, ready: false, parts: [] })),
    })
    await worker.on(job, 'POST', '/progress', { step: { kind: 'cutting', play: 1, plays: 2 } })
    expect(await demos()).toMatchObject([
      { status: { kind: 'cutting', play: 1, plays: 2 }, match: { gameId: 'cs2', mapId: 'inferno', sourceId: 'premier', score: { us: 13, them: 7 } } },
    ])
    expect((await library()).matches).toEqual([])

    expect((await worker.video(job, 'r04_3k')).status).toBe(204)
    const early = await library()
    expect(early.matches).toMatchObject([{ isNew: true, playIds: [expect.any(String)] }])
    expect(early.matches[0]?.montage).toBeUndefined()

    await worker.video(job, 'r12_ace')
    await worker.on(job, 'POST', '/progress', { step: { kind: 'montage' } })
    expect((await demos())[0]?.status).toEqual({ kind: 'montage' })
    await worker.video(job, 'montage', 101.4)
    expect((await worker.on(job, 'POST', '/done')).status).toBe(200)
    expect(await demos()).toEqual([])

    const { matches, plays } = await library()
    const [match] = matches
    expect(match).toMatchObject({
      mapId: 'inferno',
      sourceId: 'premier',
      playedOn: '2026-12-20T19:30:00.000Z',
      stats: { kills: 24, deaths: 12, assists: 4, adr: 89, headshotKills: 12, kast: 74, rating: 1.23 },
      montage: { durationSec: 101, posted: false },
    })
    expect(match?.playIds.map((id) => plays[id])).toMatchObject([
      { title: '3K with the AK-47', tag: '3K', kinds: ['3k'], round: 4, kills: 3, durationSec: 12, best: false },
      { title: 'Ace with the AK-47', tag: 'Ace', kinds: ['ace'], round: 12, kills: 5, best: true },
    ])
    expect(match?.picture).toEqual(plays[match?.playIds[1] ?? '']?.picture)
  })

  it('deletes the demo once its plays are out', async () => {
    const { server, worker, claim, demo } = await withDemo(demoFile(), 'match.dem', { TEAM_PLAYS: '0' })
    const kept = path.join(server.dataDir, 'demos', demo.id)
    expect(existsSync(kept)).toBe(true)
    await worker.work(await claim(), facts())
    await expect.poll(() => existsSync(kept)).toBe(false)
  })

  it('can send a video in parts, and start one again', async () => {
    const { server, worker, claim, library } = await withDemo()
    const job = await claim()
    await worker.on(job, 'PUT', '/match', facts())
    const send = (part: string, offset: number, size: number, bytes: string) => worker.on(job, 'PUT', `/videos/r04_3k/${part}?offset=${offset}&size=${size}`, Buffer.from(bytes))
    expect(await (await send('wide', 0, 10, 'abcdef')).json()).toEqual({ received: 6 })
    expect((await send('wide', 3, 10, 'xxxx')).status).toBe(409)
    expect(await (await send('wide', 0, 8, 'ABCD')).json()).toEqual({ received: 4 })
    expect(await (await send('wide', 4, 8, 'EFGH')).json()).toEqual({ received: 8 })

    // Not ready without a picture.
    expect((await worker.on(job, 'POST', '/videos/r04_3k/ready', { durationSec: 9 })).status).toBe(409)
    await send('poster', 0, 3, 'jpg')
    expect((await worker.on(job, 'POST', '/videos/r04_3k/ready', { durationSec: 9 })).status).toBe(204)
    const { matches, plays } = await library()
    const play = plays[matches[0]?.playIds[0] ?? '']
    expect(play?.video).toEqual({ wide: `/media/${play?.id}/wide.mp4` })
    expect(readFileSync(path.join(server.dataDir, 'videos', play?.id ?? '', 'wide.mp4'), 'utf8')).toBe('ABCDEFGH')
  })

  it('takes only what belongs to its match', async () => {
    const { worker, claim } = await withDemo()
    const job = await claim()
    expect((await worker.on(job, 'PUT', '/videos/r04_3k/wide?offset=0&size=3', Buffer.from('abc'))).status).toBe(409)
    await worker.on(job, 'PUT', '/match', facts())
    expect((await worker.on(job, 'PUT', '/videos/r99_3k/wide?offset=0&size=3', Buffer.from('abc'))).status).toBe(404)
    expect((await worker.on(job, 'PUT', '/videos/r04_3k/..%2F..%2Fx?offset=0&size=3', Buffer.from('abc'))).status).toBe(404)
    expect((await worker.on(job, 'PUT', '/match', { ...facts(), checksum: 5 })).status).toBe(400)
    expect((await worker.on(job, 'PUT', '/match', facts({ team: facts().opponents }))).status).toBe(400)
  })
})

describe('when it goes wrong', () => {
  it('tells the player their demo is of someone else’s match, or no demo at all', async () => {
    for (const reason of ['not-in-demo', 'not-a-demo'] as const) {
      const { worker, claim, demos, server, demo } = await withDemo()
      await worker.on(await claim(), 'POST', '/fail', { reason })
      expect((await demos())[0]?.status).toEqual({ kind: 'rejected', reason })
      expect(await worker.claim()).toBeUndefined()
      await expect.poll(() => existsSync(path.join(server.dataDir, 'demos', demo.id))).toBe(false)
    }
  })

  it('tries three times, then lets the player ask for one more', async () => {
    const { browser, worker, claim, demos, demo } = await withDemo()
    for (const attempt of [1, 2, 3]) {
      const job = await claim()
      expect(job).toMatchObject({ attempt, lastAttempt: attempt === 3 })
      await worker.on(job, 'POST', '/fail', { reason: 'broken', error: 'CS2 did not start' })
      expect((await demos())[0]?.status.kind).toBe(attempt === 3 ? 'failed' : 'waiting')
    }
    expect(await worker.claim()).toBeUndefined()
    expect(await (await browser.send('POST', `/api/demos/${demo.id}/retry`)).json()).toMatchObject({ status: { kind: 'waiting', ahead: 0 } })
    expect(await claim()).toMatchObject({ attempt: 1 })
  })

  it('keeps a demo’s place when the engine is stopped by its owner, and does not count the try', async () => {
    const { worker, claim, demos, browser } = await withDemo()
    await browser.upload(demoFile(), 'later.dem')
    for (let stops = 0; stops < 4; stops += 1) {
      const job = await claim()
      expect(job).toMatchObject({ attempt: 1, demo: { fileName: 'match.dem' } })
      expect((await worker.on(job, 'POST', '/release')).status).toBe(204)
      expect((await worker.on(job, 'POST', '/progress', {})).status).toBe(409)
      expect((await demos()).map((demo) => demo.status)).toEqual([
        { kind: 'waiting', ahead: 1 },
        { kind: 'waiting', ahead: 0 },
      ])
    }
  })

  it('does not try again when that cannot help', async () => {
    const { worker, claim, demos } = await withDemo()
    await worker.on(await claim(), 'POST', '/fail', { reason: 'broken', error: 'no such map', again: false })
    expect((await demos())[0]?.status).toEqual({ kind: 'failed' })
  })

  it('goes on in the next try from what was already sent', async () => {
    const { worker, claim, library } = await withDemo()
    const match = facts()
    const first = await claim()
    await worker.on(first, 'PUT', '/match', match)
    await worker.video(first, 'r04_3k')
    await worker.on(first, 'POST', '/fail', { reason: 'broken' })
    const before = await library()

    const second = await claim()
    expect(second.videos).toEqual([
      { key: 'montage', ready: false, parts: [] },
      { key: 'r04_3k', ready: true, parts: ['poster', 'tall', 'wide'] },
      { key: 'r12_ace', ready: false, parts: [] },
    ])
    await worker.on(second, 'PUT', '/match', match)
    await worker.video(second, 'r12_ace')
    await worker.video(second, 'montage')
    await worker.on(second, 'POST', '/done')
    const after = await library()
    expect(after.matches).toHaveLength(1)
    expect(after.matches[0]?.id).toBe(before.matches[0]?.id)
    expect(after.matches[0]?.playIds).toHaveLength(2)
  })

  it('keeps the plays it got when the rest never comes', async () => {
    const { worker, claim, demos, library } = await withDemo()
    const match = facts()
    for (let attempt = 1; attempt <= 3; attempt += 1) {
      const job = await claim()
      await worker.on(job, 'PUT', '/match', match)
      if (attempt === 1) await worker.video(job, 'r04_3k')
      await worker.on(job, 'POST', '/fail', { reason: 'broken' })
    }
    expect(await demos()).toEqual([])
    const { matches, plays } = await library()
    expect(matches[0]?.playIds).toHaveLength(1)
    // The ace was the best play, but it never came.
    expect(plays[matches[0]?.playIds[0] ?? '']).toMatchObject({ title: '3K with the AK-47', best: true })
    expect(matches[0]?.montage).toBeUndefined()
  })

  it('gives the job of a worker that went silent to the next one', async () => {
    const { server, worker, claim, demos } = await withDemo()
    const lost = await claim()
    server.pass(2 * MINUTE)
    await worker.on(lost, 'POST', '/progress', {})
    server.pass(2 * MINUTE)
    await server.services.sweep()
    expect((await demos())[0]?.status.kind).toBe('finding')
    server.pass(2 * MINUTE)
    await server.services.sweep()
    expect((await demos())[0]?.status.kind).toBe('waiting')

    const next = await claim()
    expect(next.id).toBe(lost.id)
    const late = await worker.on(lost, 'PUT', '/match', facts())
    expect([late.status, await late.json()]).toEqual([409, { error: { code: 'lost-job' } }])
    expect((await worker.on(next, 'PUT', '/match', facts())).status).toBe(200)
  })

  it('knows a match the player already has, from another copy of its demo', async () => {
    const { browser, worker, claim, demos, library } = await withDemo()
    const match = facts()
    await worker.work(await claim(), match)
    await browser.upload(demoFile(), 'same-match.dem')
    expect(await (await worker.on(await claim(), 'PUT', '/match', match)).json()).toMatchObject({ goOn: false })
    expect((await demos())[0]?.status).toEqual({ kind: 'rejected', reason: 'already-here' })
    expect((await library()).matches).toHaveLength(1)
    expect(await worker.claim()).toBeUndefined()
  })

  it('leaves nothing half made behind when the player gives up on a demo', async () => {
    const { server, browser, worker, claim, demos, library, demo } = await withDemo()
    const match = facts()
    const folders = () => readdirSync(path.join(server.dataDir, 'videos'))
    const wide = (job: ClaimedJob, key: string) => worker.on(job, 'PUT', `/videos/${key}/wide?offset=0&size=3`, Buffer.from('abc'))

    const first = await claim()
    await worker.on(first, 'PUT', '/match', match)
    await wide(first, 'r04_3k')
    expect(folders()).toHaveLength(1)
    await worker.on(first, 'POST', '/fail', { reason: 'broken' })
    expect((await browser.send('DELETE', `/api/demos/${demo.id}`)).status).toBe(204)
    expect([folders(), await demos(), (await library()).matches]).toEqual([[], [], []])

    // With one play already in the library, that one stays.
    const again = await browser.upload(demoFile())
    const second = await claim()
    await worker.on(second, 'PUT', '/match', match)
    await worker.video(second, 'r04_3k')
    await wide(second, 'r12_ace')
    await worker.on(second, 'POST', '/fail', { reason: 'broken' })
    await browser.send('DELETE', `/api/demos/${again.demo.id}`)
    expect(folders()).toHaveLength(1)
    expect((await library()).matches[0]?.playIds).toHaveLength(1)
  })

  it('lets a second copy of a demo take over from one that failed', async () => {
    const { browser, worker, claim, demos, library, demo } = await withDemo()
    const match = facts()
    const first = await claim()
    await worker.on(first, 'PUT', '/match', match)
    await worker.on(first, 'POST', '/fail', { reason: 'broken', again: false })
    expect((await demos())[0]?.status.kind).toBe('failed')

    await browser.upload(demoFile(), 'copy.dem')
    const second = await claim()
    expect(await (await worker.on(second, 'PUT', '/match', match)).json()).toMatchObject({ goOn: true })
    await worker.video(second, 'r04_3k')
    // Clearing the first one off the list does not touch what the second is making.
    await browser.send('DELETE', `/api/demos/${demo.id}`)
    expect((await worker.video(second, 'r12_ace')).status).toBe(204)
    await worker.video(second, 'montage')
    await worker.on(second, 'POST', '/done')
    expect((await library()).matches).toMatchObject([{ playIds: [expect.any(String), expect.any(String)], montage: { posted: false } }])
  })

  it('gives a teammate’s copy of the same match its own plays', async () => {
    const { server, worker, claim } = await withDemo()
    const match = facts()
    await worker.work(await claim(), match)
    const mate = server.browser()
    await mate.signIn(ZYR0, 'zyr0')
    await mate.upload(demoFile())
    await worker.work(await claim(), match)
    expect((await mate.get<WireLibrary>('/api/library')).matches).toMatchObject([{ stats: { kills: 15 } }])
  })
})

describe('a demo without plays', () => {
  it('still brings its match and its numbers', async () => {
    const { worker, claim, demos, library, browser } = await withDemo()
    await worker.work(await claim(), facts({ plays: [] }))
    expect(await demos()).toEqual([])
    const { matches } = await library()
    expect(matches).toMatchObject([{ playIds: [], stats: { kills: 24 } }])
    expect(matches[0]).not.toHaveProperty('picture')
    expect(matches[0]).not.toHaveProperty('montage')
    expect(await browser.get('/api/stats/overview/cs2')).toMatchObject({ summary: { matches: 1 } })
  })
})
