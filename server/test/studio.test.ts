import { existsSync, readdirSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import type { ClipThread, CommunityFeed, Demo, OwnMontage, PublicProfile, PublicVideoPage, WireLibrary } from '../src/contract.ts'
import { MINUTE } from '../src/lib/clock.ts'
import { demoFile, facts, FROSTBYTE, play, playerWithMatch, row, startServer, ZYR0 } from './server.ts'

/** The kinds of work the engine knows, in no order that matters. */
const ALL = ['demo', 'team', 'montage']

/** A player with a match on Inferno (a 3K and an ace) and one on Mirage (a 4K), and an engine. */
async function withPlays(env: Record<string, string> = {}) {
  const server = startServer({ TEAM_PLAYS: '0', ...env })
  const { browser } = await playerWithMatch(server)
  const worker = server.worker()
  server.pass(MINUTE)
  await browser.upload(demoFile(), 'mirage.dem')
  const job = await worker.claim()
  if (!job) throw new Error('there is no job to claim')
  await worker.work(job, facts({ map: 'de_mirage', plays: [play(8, 4)], team: [row(FROSTBYTE, 'frostbyte', 20, 15)] }))

  const { plays } = await browser.get<WireLibrary>('/api/library')
  const named = (tag: string) => Object.values(plays).find((one) => one.tag === tag)?.id ?? ''
  const [threeKill, ace, fourKill] = [named('3K'), named('Ace'), named('4K')]
  const ask = (playIds: string[], title?: string) => browser.send('POST', '/api/studio/montages', { playIds, title })
  const make = async (playIds = [ace, fourKill], title?: string) => {
    const response = await ask(playIds, title)
    if (response.status !== 201) throw new Error(`it was not made: ${response.status} ${await response.text()}`)
    return (await response.json()) as OwnMontage
  }
  const montages = () => browser.get<OwnMontage[]>('/api/studio/montages')
  const heard: string[] = []
  const { id: playerId } = server.services.players.bySteamId(FROSTBYTE) ?? { id: '' }
  server.services.hub.listen(playerId, (topics) => heard.push(...topics))
  return { server, browser, worker, threeKill, ace, fourKill, ask, make, montages, heard, visitor: server.browser() }
}

describe('a montage the player puts together', () => {
  it('is made of their own plays, from any match, in the order they like', async () => {
    const { server, worker, threeKill, ace, fourKill, make, montages, heard } = await withPlays()
    const asked = await make([threeKill, fourKill, ace])
    expect(asked).toEqual({
      id: expect.any(String),
      title: 'Ace, 4K, and 3K montage',
      playIds: [threeKill, fourKill, ace],
      picture: { src: `/media/${asked.id}/poster.jpg` },
      durationSec: 37,
      madeAt: '2026-12-22T12:01:00.000Z',
      status: { kind: 'waiting', ahead: 0 },
    })
    expect(await montages()).toEqual([asked])
    expect(heard).toEqual(['studio'])

    const job = await worker.claimMontage()
    expect(job).toMatchObject({ kind: 'montage', attempt: 1, lastAttempt: false, montage: { id: asked.id, title: asked.title }, videos: [{ key: 'mix', ready: false, parts: ['poster'] }] })
    expect(job.plays.map((one) => one.id)).toEqual([threeKill, fourKill, ace])
    expect(job.plays[2]).toEqual({ id: ace, durationSec: 12.4, files: { poster: 14, tall: 12, wide: 12 } })
    expect((await montages())[0]?.status).toEqual({ kind: 'making' })

    const whole = await worker.on(job, 'GET', `/plays/${ace}/wide`)
    expect([whole.status, whole.headers.get('content-type'), await whole.text()]).toEqual([200, 'video/mp4', 'r12_ace wide'])
    const rest = await server.app.request(`/worker/jobs/${job.id}/plays/${ace}/tall`, {
      headers: { authorization: `Bearer ${server.config.workerToken}`, 'x-lease': job.lease, range: 'bytes=8-' },
    })
    expect([rest.status, await rest.text()]).toEqual([206, 'tall'])

    heard.length = 0
    expect((await worker.join(job)).status).toBe(204)
    const [ready] = await montages()
    expect(ready).toEqual({
      ...asked,
      durationSec: 43,
      status: { kind: 'ready', posted: false, video: { wide: `/media/${asked.id}/wide.mp4`, tall: `/media/${asked.id}/tall.mp4` } },
    })
    expect(new Set(heard)).toEqual(new Set(['studio']))
    expect(await worker.claim(ALL)).toBeUndefined()
  })

  it('has a face before it is made, for its player alone', async () => {
    const { server, worker, browser, visitor, make } = await withPlays()
    const { browser: other } = await playerWithMatch(server, ZYR0, 'zyr0')
    const { id } = await make()
    const poster = async (who: typeof browser) => {
      const answer = await who.send('GET', `/media/${id}/poster.jpg`)
      return answer.status === 200 ? await answer.text() : answer.status
    }
    // The ace's: the strongest of its plays.
    expect([await poster(browser), await poster(other), await poster(visitor)]).toEqual(['r12_ace poster', 404, 404])
    expect((await browser.send('GET', `/media/${id}/wide.mp4`)).status).toBe(404)
    await worker.join(await worker.claimMontage())
    expect([await poster(browser), await poster(other), await poster(visitor)]).toEqual(['r12_ace poster', 404, 404])
    expect((await browser.send('GET', `/media/${id}/wide.mp4`)).status).toBe(200)
  })

  it('has the name they give it, or one of its own', async () => {
    const { ask, make, montages } = await withPlays({ MONTAGES_AT_ONCE: '9' })
    expect((await make(undefined, '  Cold \n nights\u202e ')).title).toBe('Cold nights')
    expect((await make(undefined, ' \t ')).title).toBe('Ace and 4K montage')
    expect((await ask([], 'x')).status).toBe(400)
    const { ace, fourKill } = await withPlays()
    expect((await ask([ace, fourKill], 'x'.repeat(61))).status).toBe(400)
    // The newest is first.
    expect((await montages()).map((one) => one.title)).toEqual(['Ace and 4K montage', 'Cold nights'])
  })

  it('takes nothing but the player’s own plays, each of them once', async () => {
    const { server, worker, browser, visitor, ace, fourKill, ask, make } = await withPlays()
    const code = async (response: Promise<Response>) => {
      const answer = await response
      return [answer.status, ((await answer.json()) as { error: { code: string } }).error.code]
    }
    expect(await code(ask([ace]))).toEqual([400, 'invalid'])
    expect(await code(ask([ace, ace]))).toEqual([400, 'invalid'])
    expect(await code(ask(Array.from({ length: 21 }, (_, index) => `play-${index}`)))).toEqual([400, 'invalid'])
    expect(await code(ask([ace, 'nothing']))).toEqual([404, 'not-found'])
    const { matches } = await browser.get<WireLibrary>('/api/library')
    expect(await code(ask([ace, matches[0]?.montage?.id ?? '']))).toEqual([404, 'not-found'])
    const montage = await make()
    await worker.join(await worker.claimMontage())
    expect(await code(ask([ace, montage.id]))).toEqual([404, 'not-found'])

    const { browser: other } = await playerWithMatch(server, ZYR0, 'zyr0')
    expect(await code(other.send('POST', '/api/studio/montages', { playIds: [ace, fourKill] }))).toEqual([404, 'not-found'])
    expect(await other.get('/api/studio/montages')).toEqual([])
    expect(await code(other.send('DELETE', `/api/studio/montages/${montage.id}`))).toEqual([404, 'not-found'])
    expect(await code(visitor.send('POST', '/api/studio/montages', { playIds: [ace, fourKill] }))).toEqual([401, 'sign-in'])
    expect(await code(visitor.send('GET', '/api/studio/montages'))).toEqual([401, 'sign-in'])
  })

  it('is one of a few in the making at once', async () => {
    const { worker, ask, make, ace, fourKill, montages } = await withPlays({ MONTAGES_AT_ONCE: '2' })
    await make()
    await make()
    const third = await ask([ace, fourKill])
    expect([third.status, await third.json()]).toEqual([429, { error: { code: 'too-many-montages', limit: 2 } }])
    expect((await montages()).map((one) => one.status)).toEqual([
      { kind: 'waiting', ahead: 1 },
      { kind: 'waiting', ahead: 0 },
    ])
    await worker.join(await worker.claimMontage())
    expect((await ask([ace, fourKill])).status).toBe(201)
  })

  it('is refused when the disk is nearly full, and leaves nothing on it', async () => {
    const { server, ask, ace, fourKill, montages } = await withPlays()
    const folders = () => readdirSync(path.join(server.dataDir, 'videos')).length
    const before = folders()
    server.config.minFreeBytes = Number.MAX_SAFE_INTEGER
    const response = await ask([ace, fourKill])
    expect([response.status, await response.json()]).toEqual([507, { error: { code: 'full' } }])
    expect([await montages(), folders()]).toEqual([[], before])
  })
})

describe('the engine and the montages', () => {
  it('meet before the demos, and a team’s plays make way', async () => {
    const { server, worker, make } = await withPlays({ TEAM_PLAYS: '1' })
    const mate = server.browser()
    await mate.signIn(ZYR0, 'zyr0')
    await mate.upload(demoFile())
    // The teammates of both matches wait too, behind the demo that just came in.
    const first = await worker.claim(ALL)
    expect(first?.kind).toBe('demo')
    await worker.on(first as NonNullable<typeof first>, 'POST', '/release')
    await make()
    const montage = await worker.claim(ALL)
    expect(montage?.kind).toBe('montage')
    // An engine from before montages goes on with what it knows.
    expect((await worker.claim(['demo', 'team']))?.kind).toBe('demo')
    const team = await worker.claim(['team'])
    if (!team || !montage) throw new Error('there is no job to claim')
    const say = async () => ((await (await worker.on(team, 'POST', '/progress', {})).json()) as { stepAside: boolean }).stepAside
    expect(await say()).toBe(false)
    await worker.on(montage, 'POST', '/release')
    expect(await say()).toBe(true)
  })

  it('speak only of the plays that are in one', async () => {
    const { server, browser, worker, threeKill, ace, make } = await withPlays()
    await make()
    const job = await worker.claimMontage()
    const status = async (address: string, method = 'GET', body?: unknown) => (await worker.on(job, method, address, body)).status
    expect(await status(`/plays/${ace}/wide`)).toBe(200)
    expect(await status(`/plays/${threeKill}/wide`)).toBe(404)
    expect(await status(`/plays/${ace}/..%2F..%2Flenqj.db`)).toBe(404)
    expect(await status('/videos/r12_ace/wide?offset=0&size=3', 'PUT', Buffer.from('abc'))).toBe(404)
    // A montage is no demo, and a demo no montage.
    expect(await status('/demo')).toBe(404)
    expect(await status('/match', 'PUT', facts())).toBe(404)
    await browser.upload(demoFile())
    const demo = await worker.claim()
    if (!demo) throw new Error('there is no job to claim')
    expect((await worker.on(demo, 'GET', `/plays/${ace}/wide`)).status).toBe(404)
    // Nothing is done before it is here.
    expect(await status('/done', 'POST')).toBe(409)
    expect(await status('/videos/mix/ready', 'POST', { durationSec: 40 })).toBe(409)
    expect(server.services.jobs.byId(job.id)?.state).toBe('running')
  })

  it('try three times, then the player can ask for one more', async () => {
    const { browser, worker, make, montages } = await withPlays()
    const { id } = await make()
    const retry = () => browser.send('POST', `/api/studio/montages/${id}/retry`)
    expect((await retry()).status).toBe(409)
    for (const attempt of [1, 2, 3]) {
      const job = await worker.claimMontage()
      expect(job).toMatchObject({ attempt, lastAttempt: attempt === 3 })
      // Nothing about a montage can be wrong with a demo.
      await worker.on(job, 'POST', '/fail', attempt === 1 ? { reason: 'broken', error: 'ffmpeg stopped' } : { reason: 'broken' })
      expect((await montages())[0]?.status.kind).toBe(attempt === 3 ? 'failed' : 'waiting')
    }
    expect(await worker.claim(ALL)).toBeUndefined()
    expect(await (await retry()).json()).toMatchObject({ id, status: { kind: 'waiting', ahead: 0 } })
    await worker.join(await worker.claimMontage())
    expect((await montages())[0]?.status.kind).toBe('ready')
    expect((await retry()).status).toBe(409)

    await make()
    await worker.on(await worker.claimMontage(), 'POST', '/fail', { reason: 'not-a-demo' })
    expect((await montages())[0]?.status.kind).toBe('failed')
  })

  it('part when the player deletes it in the middle', async () => {
    const { server, browser, worker, make, montages, heard } = await withPlays()
    const { id } = await make()
    const next = await make()
    const folder = path.join(server.dataDir, 'videos', id)
    const job = await worker.claimMontage()
    await worker.on(job, 'PUT', '/videos/mix/wide?offset=0&size=3', Buffer.from('abc'))
    expect(existsSync(folder)).toBe(true)
    heard.length = 0
    expect((await browser.send('DELETE', `/api/studio/montages/${id}`)).status).toBe(204)
    const late = await worker.on(job, 'PUT', '/videos/mix/tall?offset=0&size=3', Buffer.from('abc'))
    expect([late.status, await late.json()]).toEqual([409, { error: { code: 'lost-job' } }])
    expect([existsSync(folder), (await montages()).map((one) => [one.id, one.status])]).toEqual([false, [[next.id, { kind: 'waiting', ahead: 0 }]]])
    expect(new Set(heard)).toEqual(new Set(['studio']))
  })
})

describe('a montage that is out', () => {
  it('goes public like any other video, and leaves nothing behind when it is deleted', async () => {
    const { server, browser, visitor, worker, ace, threeKill, fourKill, make, montages } = await withPlays()
    const across = await make([ace, fourKill])
    const { id } = await make([ace, threeKill], 'Inferno only')
    await worker.join(await worker.claimMontage())
    await worker.join(await worker.claimMontage())
    expect((await visitor.send('GET', `/media/${id}/wide.mp4`)).status).toBe(404)

    for (const one of [id, across.id]) expect((await browser.send('PUT', `/api/videos/${one}/post`, { on: true })).status).toBe(204)
    expect((await montages()).map((one) => one.status)).toMatchObject([{ posted: true }, { posted: true }])
    expect((await visitor.send('GET', `/media/${id}/wide.mp4`)).status).toBe(200)

    // Its map shows only when all its plays are from there.
    const feed = await visitor.get<CommunityFeed>('/api/community?period=week')
    expect(feed.fragmovies.find((clip) => clip.id === id)).toMatchObject({ title: 'Inferno only', gameId: 'cs2', mapId: 'inferno', durationSec: 43 })
    const mixed = feed.fragmovies.find((clip) => clip.id === across.id)
    expect(mixed).toMatchObject({ title: 'Ace and 4K montage', gameId: 'cs2' })
    expect(mixed).not.toHaveProperty('mapId')
    expect((await visitor.get<PublicVideoPage>(`/api/videos/${id}`)).video).toMatchObject({ title: 'Inferno only', facts: ['Montage', '2 plays'] })
    expect(await visitor.get<ClipThread>(`/api/clips/${across.id}`)).toMatchObject({ clip: { title: 'Ace and 4K montage' } })
    expect((await visitor.get<PublicProfile>('/api/profiles/frostbyte')).montages).toHaveLength(2)
    const preview = (one: string) => server.services.community.preview(one)?.line
    expect([preview(id), preview(across.id)]).toEqual(['frostbyte on Inferno, 2 plays in 0:43.', 'frostbyte, 2 plays in 0:43.'])
    const saved = await browser.send('GET', `/media/${across.id}/tall.mp4?download`)
    expect(saved.headers.get('content-disposition')).toBe('attachment; filename="frostbyte-ace-and-4k-montage-tall.mp4"')

    // It is no part of a match, and deleting it takes no play with it.
    const { matches, plays } = await browser.get<WireLibrary>('/api/library')
    expect(matches.map((match) => match.montage?.id)).not.toContain(id)
    expect((await browser.send('DELETE', `/api/studio/montages/${id}`)).status).toBe(204)
    expect((await visitor.send('GET', `/api/clips/${id}`)).status).toBe(404)
    expect((await visitor.get<CommunityFeed>('/api/community?period=week')).fragmovies.map((clip) => clip.id)).toEqual([across.id])
    expect(existsSync(path.join(server.dataDir, 'videos', id))).toBe(false)
    expect((await browser.get<WireLibrary>('/api/library')).plays).toEqual(plays)
    // The automatic one of a match is not the player's to delete here.
    expect((await browser.send('DELETE', `/api/studio/montages/${matches[0]?.montage?.id}`)).status).toBe(404)
  })

  it('does not get in the way of the demos', async () => {
    const { browser, worker, make } = await withPlays()
    await browser.upload(demoFile())
    await make()
    expect((await browser.get<Demo[]>('/api/demos'))[0]?.status).toEqual({ kind: 'waiting', ahead: 0 })
    await worker.join(await worker.claimMontage())
    expect((await worker.claim(ALL))?.kind).toBe('demo')
  })
})
