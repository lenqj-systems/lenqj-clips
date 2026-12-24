import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import Database from 'better-sqlite3'
import { describe, expect, it } from 'vitest'
import type { Claim, ClipThread, Demo, MatchTeam, PublicVideoPage, Showcase, StatsOverview, WireLibrary } from '../src/contract.ts'
import type { MatchFacts } from '../src/games/facts.ts'
import { MINUTE } from '../src/lib/clock.ts'
import { migrate } from '../src/store/database.ts'
import { migrations } from '../src/store/migrations.ts'
import { D4N, demoFile, facts, FROSTBYTE, KAPA, MIHU, play, row, startServer, ZYR0, type Browser, type ClaimedJob, type TestServer } from './server.ts'

/** The whole five: frostbyte uploads, zyr0 and mihu and kapa have plays, d4n has none. */
const FIVE = [row(MIHU, 'mihu', 14, 15), row(FROSTBYTE, 'frostbyte', 24, 12), row(ZYR0, 'zyr0', 19, 14), row(D4N, 'd4n', 9, 16), row(KAPA, 'kapa', 14, 13)]
const PLAYS: Readonly<Record<string, MatchFacts['plays']>> = {
  [ZYR0]: [play(4), play(17, 4)],
  [MIHU]: [play(2), play(9, 5), play(12)],
  [KAPA]: [play(20, 4)],
}
const BOTH = ['demo', 'team']

const matchOfFive = (change: Partial<MatchFacts> = {}) => facts({ team: FIVE, ...change })

/** frostbyte's demo with their own plays out, and the teammates' next in line. */
async function withOwnPlays({ change = {}, env = {} }: { change?: Partial<MatchFacts>; env?: Record<string, string> } = {}) {
  const server = startServer(env)
  const browser = await signedIn(server, FROSTBYTE, 'frostbyte')
  const { demo } = await browser.upload(demoFile())
  const worker = server.worker()
  const match = matchOfFive(change)
  await worker.work(await claimed(server), match)
  const library = await browser.get<WireLibrary>('/api/library')
  const matchId = library.matches[0]?.id ?? ''
  const team = async () => {
    const answer = await browser.get<MatchTeam | null>(`/api/team/matches/${matchId}`)
    if (!answer) throw new Error('the match shows no team')
    return answer
  }
  const mate = async (name: string) => {
    const found = (await team()).mates.find((one) => one.name === name)
    if (!found) throw new Error(`${name} is not on the team`)
    return found
  }
  return { server, browser, worker, demo, match, matchId, team, mate, file: path.join(server.dataDir, 'demos', demo.id) }
}

/** The same with everything done. */
async function withTeam(options: Parameters<typeof withOwnPlays>[0] = {}) {
  const made = await withOwnPlays(options)
  await made.worker.teamWork(await claimed(made.server, BOTH), made.match, PLAYS)
  return made
}

async function signedIn(server: TestServer, steamId: string, name: string): Promise<Browser> {
  const browser = server.browser()
  await browser.signIn(steamId, name)
  return browser
}

async function claimed(server: TestServer, kinds?: readonly string[]): Promise<ClaimedJob> {
  const job = await server.worker().claim(kinds)
  if (!job) throw new Error('there is no job to claim')
  return job
}

/** Changes, by topic, that reach a player's open page from here on. */
function heard(server: TestServer, steamId: string): string[] {
  const topics: string[] = []
  server.services.hub.listen(server.services.players.bySteamId(steamId)?.id ?? '', (said) => topics.push(...said))
  return topics
}

const status = async (browser: Browser, address: string) => (await browser.send('GET', address)).status

describe('the teammates’ plays', () => {
  it('come after the player’s own, for an engine that knows how', async () => {
    const server = startServer()
    const browser = await signedIn(server, FROSTBYTE, 'frostbyte')
    const { demo } = await browser.upload(demoFile())
    const worker = server.worker()
    const match = matchOfFive()
    const own = await claimed(server, BOTH)
    expect(own).toMatchObject({ kind: 'demo', demo: { id: demo.id } })
    expect(own).not.toHaveProperty('mates')
    await worker.on(own, 'PUT', '/match', match)
    for (const key of ['r04_3k', 'r12_ace', 'montage']) await worker.video(own, key)
    expect(await (await worker.on(own, 'POST', '/done')).json()).toEqual({ next: 'team' })

    // The player's side of it is over, but the demo is still needed.
    const file = path.join(server.dataDir, 'demos', demo.id)
    expect(await browser.get<Demo[]>('/api/demos')).toEqual([])
    expect(existsSync(file)).toBe(true)
    expect(await worker.claim()).toBeUndefined()

    const job = await claimed(server, BOTH)
    expect(job).toMatchObject({ kind: 'team', attempt: 1, demo: { id: demo.id }, player: { steamId: FROSTBYTE } })
    // In the scoreboard's order, without the player and the other team.
    expect(job.mates).toEqual([
      { steamId: ZYR0, name: 'zyr0' },
      { steamId: KAPA, name: 'kapa' },
      { steamId: MIHU, name: 'mihu' },
      { steamId: D4N, name: 'd4n' },
    ])
    expect(job.videos).toContainEqual({ key: 'team', ready: false, parts: [] })
    expect((await worker.on(job, 'GET', '/demo')).status).toBe(200)

    await worker.teamWork(job, match, PLAYS)
    expect(await worker.claim(BOTH)).toBeUndefined()
    await expect.poll(() => existsSync(file)).toBe(false)
  })

  it('show the player who was there, how far the engine is, and each play as it comes', async () => {
    const server = startServer()
    const browser = await signedIn(server, FROSTBYTE, 'frostbyte')
    await browser.upload(demoFile())
    const worker = server.worker()
    const match = matchOfFive()
    const own = await claimed(server)
    await worker.on(own, 'PUT', '/match', match)
    await worker.video(own, 'r04_3k')
    const matchId = (await browser.get<WireLibrary>('/api/library')).matches[0]?.id ?? ''
    const team = () => browser.get<MatchTeam>(`/api/team/matches/${matchId}`)

    // The player's own plays are still being cut.
    expect(await team()).toMatchObject({ matchId, step: { kind: 'waiting' }, mates: ['zyr0', 'kapa', 'mihu', 'd4n'].map((name) => ({ name, onPlatform: false, plays: [] })) })
    expect((await team()).mates[0]).not.toHaveProperty('found')
    await worker.video(own, 'r12_ace')
    await worker.on(own, 'POST', '/done')
    expect((await team()).step).toEqual({ kind: 'waiting' })

    const said = heard(server, FROSTBYTE)
    const job = await claimed(server, BOTH)
    expect((await team()).step).toEqual({ kind: 'finding' })
    await worker.on(job, 'PUT', `/players/${ZYR0}/match`, { ...match, plays: PLAYS[ZYR0] })
    await worker.on(job, 'PUT', `/players/${D4N}/match`, { ...match, plays: [] })
    await worker.on(job, 'POST', '/progress', { step: { kind: 'cutting', play: 1, plays: 6 } })
    await worker.video(job, 'r04_3k', 12.4, `/players/${ZYR0}`)
    const now = await team()
    expect(now.step).toEqual({ kind: 'cutting', play: 1, plays: 6 })
    expect(now.mates).toMatchObject([
      { name: 'zyr0', found: 2, claimCode: expect.stringMatching(/^[a-z0-9]{20}$/), plays: [{ matchId, by: 'zyr0', title: '3K with the AK-47', round: 4, best: false }] },
      { name: 'kapa', plays: [] },
      { name: 'mihu', plays: [] },
      { name: 'd4n', found: 0, plays: [] },
    ])
    expect(now.mates[3]).not.toHaveProperty('claimCode')
    expect(now).not.toHaveProperty('montage')
    expect(new Set(said)).toEqual(new Set(['team']))
  })

  it('end as a team montage of everyone’s plays, in the order they were played', async () => {
    const { team, matchId } = await withTeam()
    const { mates, plays, montage, step } = await team()
    expect(step).toBeUndefined()
    expect(mates.map(({ name, found, plays: list }) => [name, found, list.map((one) => one.round)])).toEqual([
      ['zyr0', 2, [4, 17]],
      ['kapa', 1, [20]],
      ['mihu', 3, [2, 9, 12]],
      ['d4n', 0, []],
    ])
    expect(montage).toMatchObject({ durationSec: 128, posted: false, players: ['frostbyte', 'zyr0', 'kapa', 'mihu'] })
    expect(montage?.video).toEqual({ wide: `/media/${montage?.id}/wide.mp4`, tall: `/media/${montage?.id}/tall.mp4` })
    // Round 4 and round 12 were played by two of them: the player goes first.
    expect(montage?.playIds.map((id) => [plays[id]?.round, plays[id]?.by])).toEqual([
      [2, 'mihu'],
      [4, 'frostbyte'],
      [4, 'zyr0'],
      [9, 'mihu'],
      [12, 'frostbyte'],
      [12, 'mihu'],
      [17, 'zyr0'],
      [20, 'kapa'],
    ])
    expect(Object.values(plays).every((one) => one.matchId === matchId)).toBe(true)
  })

  it('leave the player’s own match as it was', async () => {
    const { server, browser, matchId, worker, match } = await withOwnPlays()
    await browser.send('POST', `/api/library/${matchId}/seen`)
    server.pass(MINUTE)
    const before = await browser.get<WireLibrary>('/api/library')
    await worker.teamWork(await claimed(server, BOTH), match, PLAYS)
    expect(await browser.get<WireLibrary>('/api/library')).toEqual(before)
    expect(before.matches[0]).toMatchObject({ isNew: false, playIds: [expect.any(String), expect.any(String)], montage: { durationSec: 101 } })
  })

  it('are of people on the player’s side only: no bots, no opponents, no more than one substitute', async () => {
    const bots = [row('0', 'BOT Kyle', 30, 1), row('90071992547409920', 'LAN guest', 29, 1)]
    const many = Array.from({ length: 6 }, (_, index) => row(`7656119800000001${index}`, `sub ${index}`, 6 - index, 9))
    const { team, server } = await withOwnPlays({ change: { team: [...bots, row(FROSTBYTE, 'frostbyte', 24, 12), ...many] } })
    expect((await team()).mates.map((mate) => mate.name)).toEqual(['sub 0', 'sub 1', 'sub 2', 'sub 3', 'sub 4'])
    const job = await claimed(server, BOTH)
    const vortex = facts().opponents[0]
    const asked = await server.worker().on(job, 'PUT', `/players/${vortex?.steamId}/match`, matchOfFive())
    expect(asked.status).toBe(400)
  })

  it('need no work when nobody else was there, or when they are switched off', async () => {
    const alone = await withOwnPlays({ change: { team: [row(FROSTBYTE, 'frostbyte', 24, 12), row('0', 'BOT Kyle', 1, 9)] } })
    const off = await withOwnPlays({ env: { TEAM_PLAYS: '0' } })
    for (const { worker, browser, matchId, file } of [alone, off]) {
      expect(await worker.claim(BOTH)).toBeUndefined()
      expect(await browser.get(`/api/team/matches/${matchId}`)).toBeNull()
      await expect.poll(() => existsSync(file)).toBe(false)
    }
  })

  it('tell two players with the same name apart', async () => {
    const twins = [row(FROSTBYTE, 'frostbyte', 24, 12), row(ZYR0, 'frostbyte', 19, 14), row(MIHU, 'mihu', 14, 15), row(KAPA, 'mihu', 14, 16), row(D4N, '\u202e', 9, 16)]
    const { team, server, worker, match } = await withOwnPlays({ change: { team: twins } })
    await worker.teamWork(await claimed(server, BOTH), match, PLAYS)
    const { mates, montage } = await team()
    expect(mates.map((mate) => mate.name)).toEqual(['frostbyte (2)', 'mihu', 'mihu (2)', 'Player'])
    expect(mates.map((mate) => new Set(mate.plays.map((one) => one.by)))).toEqual([new Set(['frostbyte (2)']), new Set(['mihu']), new Set(['mihu (2)']), new Set()])
    expect(montage?.players).toEqual(['frostbyte', 'frostbyte (2)', 'mihu', 'mihu (2)'])
  })

  it('are nobody’s business but the uploader’s', async () => {
    const { server, matchId } = await withTeam()
    const other = await signedIn(server, D4N, 'd4n')
    expect(await status(other, `/api/team/matches/${matchId}`)).toBe(404)
    expect(await status(server.browser(), `/api/team/matches/${matchId}`)).toBe(401)
  })
})

describe('what the uploader may do with them', () => {
  it('is watch, not keep, post or show', async () => {
    const { server, browser, mate } = await withTeam()
    const video = (await mate('mihu')).plays[0]?.video?.wide ?? ''
    const id = (await mate('mihu')).plays[0]?.id ?? ''
    expect(await status(browser, video)).toBe(200)
    expect(await status(browser, `${video}?download`)).toBe(404)
    expect((await browser.send('PUT', `/api/videos/${id}/post`, { on: true })).status).toBe(404)
    expect(await status(browser, `/api/videos/${id}`)).toBe(404)

    // Anyone else, the teammate next to them included, sees nothing.
    const zyr0 = await signedIn(server, ZYR0, 'zyr0')
    for (const someone of [zyr0, server.browser()]) expect(await status(someone, video)).toBe(404)
  })

  it('is have the team montage, and post it once everyone in it has their plays', async () => {
    const { server, browser, team } = await withTeam()
    const montage = (await team()).montage
    const kept = await browser.send('GET', `/media/${montage?.id}/wide.mp4?download`)
    expect(kept.headers.get('content-disposition')).toContain('frostbyte-inferno-team-montage-wide.mp4')

    const post = () => browser.send('PUT', `/api/videos/${montage?.id}/post`, { on: true })
    const refused = await post()
    expect([refused.status, await refused.json()]).toEqual([409, { error: { code: 'team-waits', names: ['zyr0', 'kapa', 'mihu'] } }])
    await signedIn(server, ZYR0, 'zyr0')
    await signedIn(server, KAPA, 'kapa')
    expect(await (await post()).json()).toEqual({ error: { code: 'team-waits', names: ['mihu'] } })
    await signedIn(server, MIHU, 'mihu')
    expect((await post()).status).toBe(204)
    expect((await team()).montage?.posted).toBe(true)

    // Public now, as what it is.
    const visitor = server.browser()
    expect(await visitor.get<PublicVideoPage>(`/api/videos/${montage?.id}`)).toMatchObject({
      video: { kind: 'montage', title: 'Inferno 13–7 team montage', facts: ['Team montage', '8 plays'], owner: { name: 'frostbyte' } },
    })
    expect(await visitor.get<ClipThread>(`/api/clips/${montage?.id}`)).toMatchObject({ clip: { title: 'Inferno 13–7 team montage' } })
    expect((await browser.send('PUT', `/api/videos/${montage?.id}/post`, { on: false })).status).toBe(204)
    expect(await status(visitor, `/api/videos/${montage?.id}`)).toBe(404)
  })

  it('does not make the team montage the site’s own example', async () => {
    const { browser, server, team } = await withTeam()
    for (const [steamId, name] of [[ZYR0, 'zyr0'], [KAPA, 'kapa'], [MIHU, 'mihu']] as const) await signedIn(server, steamId, name)
    const { matches } = await browser.get<WireLibrary>('/api/library')
    for (const id of [...(matches[0]?.playIds ?? []), (await team()).montage?.id]) await browser.send('PUT', `/api/videos/${id}/post`, { on: true })
    expect(await browser.get('/api/showcase')).toBeNull()
    await browser.send('PUT', `/api/videos/${matches[0]?.montage?.id}/post`, { on: true })
    expect(await browser.get<Showcase>('/api/showcase')).toMatchObject({ match: { montage: { id: matches[0]?.montage?.id } } })
  })
})

describe('a teammate’s link', () => {
  it('opens their plays for whoever holds it, best first', async () => {
    const { server, mate } = await withTeam()
    const code = (await mate('mihu')).claimCode ?? ''
    const visitor = server.browser()
    const claim = await visitor.get<Claim>(`/api/claims/${code}`)
    expect(claim).toMatchObject({
      code,
      name: 'mihu',
      from: 'frostbyte',
      state: 'open',
      match: { gameId: 'cs2', mapId: 'inferno', sourceId: 'premier', playedOn: '2026-12-20T19:30:00.000Z', score: { us: 13, them: 7 } },
      plays: [
        { title: 'Ace with the AK-47', round: 9, best: true, by: 'mihu' },
        { round: 2, best: false },
        { round: 12, best: false },
      ],
    })
    expect(claim).not.toHaveProperty('montage')

    const [best] = claim.plays
    expect(await status(visitor, best?.video?.tall ?? '')).toBe(200)
    expect(await status(visitor, best?.picture.src ?? '')).toBe(200)
    // The code is for this link's plays, and only to watch them.
    const bare = (best?.video?.tall ?? '').split('?')[0]
    expect(await status(visitor, bare ?? '')).toBe(404)
    expect(await status(visitor, `${bare}?code=${(await mate('zyr0')).claimCode}`)).toBe(404)
    expect(await status(visitor, `${best?.video?.tall}&download`)).toBe(404)
    expect(await status(visitor, '/api/claims/nothing')).toBe(404)
  })

  it('hands them to the player in the demo, and to nobody else', async () => {
    const { server, mate } = await withTeam()
    const code = (await mate('mihu')).claimCode ?? ''
    const friend = await signedIn(server, D4N, 'd4n')
    expect(await friend.get<Claim>(`/api/claims/${code}`)).toMatchObject({ state: 'open', name: 'mihu' })
    expect((await friend.get<WireLibrary>('/api/library')).matches).toEqual([])

    const said = heard(server, FROSTBYTE)
    const mihu = await signedIn(server, MIHU, 'mihu.')
    expect(said).toEqual(['team'])
    const claim = await mihu.get<Claim>(`/api/claims/${code}`)
    expect(claim).toMatchObject({ state: 'yours', name: 'mihu.', from: 'frostbyte', montage: { durationSec: 45, posted: false } })
    expect(claim.plays.map((one) => one.video?.wide)).toEqual(claim.plays.map((one) => `/media/${one.id}/wide.mp4`))

    // In their library like any match of theirs, with where it came from.
    const { matches, plays } = await mihu.get<WireLibrary>('/api/library')
    expect(matches).toMatchObject([{ uploadedBy: 'frostbyte', isNew: true, playIds: [expect.any(String), expect.any(String), expect.any(String)], stats: { kills: 14, deaths: 15 } }])
    expect(Object.keys(plays).sort()).toEqual(claim.plays.map((one) => one.id).sort())
    expect(await mihu.get<StatsOverview>('/api/stats/overview/cs2')).toMatchObject({ summary: { matches: 1 } })
    // Their own teammates' plays are not theirs to see: the demo was not.
    expect(await mihu.get(`/api/team/matches/${matches[0]?.id}`)).toBeNull()
    const own = claim.plays[0]
    expect(await status(mihu, `${own?.video?.wide}?download`)).toBe(200)
    expect((await mihu.send('PUT', `/api/videos/${own?.id}/post`, { on: true })).status).toBe(204)

    // From now on the link only says whose they are.
    for (const someone of [friend, server.browser()]) {
      const taken = await someone.get<Claim>(`/api/claims/${code}`)
      expect(taken).toMatchObject({ state: 'taken', name: 'mihu.', plays: [] })
      expect(taken).not.toHaveProperty('montage')
    }
    expect(await status(server.browser(), `/media/${claim.plays[1]?.id}/wide.mp4?code=${code}`)).toBe(404)
    expect(await mate('mihu')).toMatchObject({ onPlatform: true, found: 3, plays: [{}, {}, {}] })
    expect(await mate('mihu')).not.toHaveProperty('claimCode')
  })

  it('says in a chat who it is for, and stays out of search engines', async () => {
    const { server, mate } = await withTeam()
    mkdirSync(server.config.siteDir, { recursive: true })
    writeFileSync(path.join(server.config.siteDir, 'index.html'), '<html><head></head></html>')
    const code = (await mate('mihu')).claimCode ?? ''
    const page = async (address: string) => (await server.browser().send('GET', address)).text()
    const sent = await page(`/claim/${code}`)
    expect(sent).toContain('<meta property="og:title" content="mihu, you have 3 plays" />')
    expect(sent).toContain('<meta property="og:description" content="From frostbyte’s demo of Inferno 13–7" />')
    expect(sent).toContain('<meta name="robots" content="noindex" />')
    expect(sent).not.toContain('og:image')
    await signedIn(server, MIHU, 'mihu')
    for (const address of [`/claim/${code}`, '/claim/nothing']) {
      expect(await page(address)).toContain('noindex')
      expect(await page(address)).not.toContain('og:title')
    }
    expect(await page('/plays')).not.toContain('noindex')
  })

  it('leads to someone nobody else can find on the site', async () => {
    const { server } = await withTeam()
    const id = server.services.players.bySteamId(MIHU)?.handle ?? ''
    const visitor = server.browser()
    expect(await status(visitor, `/api/profiles/${encodeURIComponent(id)}`)).toBe(404)
    expect(await visitor.get('/api/search?q=mihu')).toMatchObject({ people: [], clips: [] })
    // Their name is free until they come.
    await signedIn(server, D4N, 'mihu')
    const mihu = await signedIn(server, MIHU, 'mihu')
    expect(await mihu.get('/api/session')).toMatchObject({ player: { id: 'mihu-2', name: 'mihu' } })
  })
})

describe('a teammate who is on the site already', () => {
  it('has the plays at once, and the numbers also without any', async () => {
    const { server, worker, match, mate } = await withOwnPlays()
    const zyr0 = await signedIn(server, ZYR0, 'zyr0')
    const d4n = await signedIn(server, D4N, 'd4n')
    const said = heard(server, ZYR0)
    const job = await claimed(server, BOTH)
    await worker.on(job, 'PUT', `/players/${ZYR0}/match`, { ...match, plays: PLAYS[ZYR0] })
    expect((await zyr0.get<WireLibrary>('/api/library')).matches).toEqual([])
    await worker.video(job, 'r04_3k', 12.4, `/players/${ZYR0}`)
    expect(said).toEqual(['library', 'stats'])
    expect((await zyr0.get<WireLibrary>('/api/library')).matches).toMatchObject([{ uploadedBy: 'frostbyte', isNew: true, playIds: [expect.any(String)] }])
    expect(await mate('zyr0')).toMatchObject({ onPlatform: true, found: 2 })
    expect(await mate('zyr0')).not.toHaveProperty('claimCode')

    await worker.teamWork(job, match, PLAYS)
    expect((await d4n.get<WireLibrary>('/api/library')).matches).toMatchObject([{ uploadedBy: 'frostbyte', playIds: [], stats: { kills: 9 } }])
  })

  it('who has the match from their own demo keeps that one', async () => {
    const { server, worker, match, mate, team } = await withOwnPlays()
    const zyr0 = await signedIn(server, ZYR0, 'zyr0')
    await zyr0.upload(demoFile())
    // Someone's own plays go before anyone's teammates.
    const own = await claimed(server, BOTH)
    expect(own).toMatchObject({ kind: 'demo', player: { steamId: ZYR0 } })
    await worker.work(own, { ...match, plays: [play(17, 4)] })

    const job = await claimed(server, BOTH)
    expect(job.kind).toBe('team')
    expect(await worker.mate(job, ZYR0, { ...match, plays: PLAYS[ZYR0] ?? [] })).toMatchObject({ goOn: false })
    await worker.teamWork(job, match, PLAYS)
    const { matches } = await zyr0.get<WireLibrary>('/api/library')
    expect(matches).toMatchObject([{ playIds: [expect.any(String)] }])
    expect(matches[0]).not.toHaveProperty('uploadedBy')
    // frostbyte sees the plays that are there, whoever's demo they came from.
    expect(await mate('zyr0')).toMatchObject({ onPlatform: true, found: 1, plays: [{ round: 17 }] })
    expect((await team()).montage?.players).toEqual(['frostbyte', 'zyr0', 'kapa', 'mihu'])

    // zyr0 uploaded the same match, so they see the same team, from what the first upload brought.
    expect(await worker.claim(BOTH)).toBeUndefined()
    const theirs = await zyr0.get<MatchTeam>(`/api/team/matches/${matches[0]?.id}`)
    expect(theirs.mates.map(({ name, found, plays }) => [name, found, plays.length])).toEqual([
      ['frostbyte', 2, 2],
      ['kapa', 1, 1],
      ['mihu', 3, 3],
      ['d4n', 0, 0],
    ])
    expect(theirs).not.toHaveProperty('montage')
    expect(await status(zyr0, theirs.mates[0]?.plays[0]?.video?.wide ?? '')).toBe(200)
  })

  it('can bring their own copy while the engine is at it, and keeps what was cut', async () => {
    const { server, worker, match, mate } = await withOwnPlays()
    const job = await claimed(server, BOTH)
    const whose = `/players/${ZYR0}`
    const theirs = { ...match, plays: PLAYS[ZYR0] ?? [] }
    await worker.on(job, 'PUT', `${whose}/match`, theirs)
    await worker.video(job, 'r04_3k', 12.4, whose)
    const code = (await mate('zyr0')).claimCode

    const zyr0 = await signedIn(server, ZYR0, 'zyr0')
    await zyr0.upload(demoFile())
    const own = await claimed(server)
    const opened = (await (await worker.on(own, 'PUT', '/match', theirs)).json()) as { goOn: boolean; videos: ClaimedJob['videos'] }
    expect(opened).toMatchObject({ goOn: true, videos: [{ key: 'montage', ready: false }, { key: 'r04_3k', ready: true }, { key: 'r17_4k', ready: false }] })

    // The other worker is told it can stop sending those.
    const late = await worker.video(job, 'r17_4k', 12.4, whose)
    expect([late.status, await late.json()]).toEqual([409, { error: { code: 'not-needed' } }])
    await worker.video(own, 'r17_4k')
    expect(await (await worker.on(own, 'POST', '/done')).json()).toEqual({ next: null })
    const { matches } = await zyr0.get<WireLibrary>('/api/library')
    expect(matches).toMatchObject([{ playIds: [expect.any(String), expect.any(String)] }])
    expect(matches[0]).not.toHaveProperty('uploadedBy')
    // The link they were sent still leads to them.
    const claim = await zyr0.get<Claim>(`/api/claims/${code}`)
    expect(claim).toMatchObject({ state: 'yours', plays: [{ round: 17 }, { round: 4 }] })
    expect(claim).not.toHaveProperty('from')
  })

  it('is told when their own copy brings nothing new', async () => {
    const { server, worker, match } = await withTeam()
    const zyr0 = await signedIn(server, ZYR0, 'zyr0')
    const { demo } = await zyr0.upload(demoFile())
    const file = path.join(server.dataDir, 'demos', demo.id)
    expect(await (await worker.on(await claimed(server), 'PUT', '/match', match)).json()).toMatchObject({ goOn: false })
    expect((await zyr0.get<Demo[]>('/api/demos'))[0]?.status).toEqual({ kind: 'rejected', reason: 'already-here' })
    await expect.poll(() => existsSync(file)).toBe(false)
  })
})

describe('when it goes wrong', () => {
  it('steps aside for someone’s own demo, and takes up where it was', async () => {
    const { server, browser, worker, match, team } = await withOwnPlays()
    const job = await claimed(server, BOTH)
    await worker.mate(job, ZYR0, { ...match, plays: PLAYS[ZYR0] ?? [] })
    const step = { step: { kind: 'cutting', play: 3, plays: 6 } }
    expect(await (await worker.on(job, 'POST', '/progress', step)).json()).toEqual({ stepAside: false })
    await browser.upload(demoFile(), 'next.dem')
    expect(await (await worker.on(job, 'POST', '/progress', step)).json()).toEqual({ stepAside: true })
    expect((await worker.on(job, 'POST', '/release')).status).toBe(204)
    expect((await team()).step).toEqual({ kind: 'waiting' })

    const next = await claimed(server, BOTH)
    expect(next).toMatchObject({ kind: 'demo', demo: { fileName: 'next.dem' } })
    expect(await (await worker.on(next, 'POST', '/progress', {})).json()).toEqual({ stepAside: false })
    await worker.work(next, matchOfFive({ plays: [] }))
    const again = await claimed(server, BOTH)
    expect(again).toMatchObject({ id: job.id, attempt: 1 })
    await worker.teamWork(again, match, PLAYS)
    expect((await team()).montage?.players).toHaveLength(4)
  })

  it('makes do with what came when the engine gives up', async () => {
    const { server, browser, worker, match, team, matchId, file } = await withOwnPlays()
    const zyr0 = await signedIn(server, ZYR0, 'zyr0')
    for (let attempt = 1; attempt <= 3; attempt += 1) {
      const job = await claimed(server, BOTH)
      expect(job.attempt).toBe(attempt)
      await worker.on(job, 'PUT', `/players/${ZYR0}/match`, { ...match, plays: PLAYS[ZYR0] })
      if (attempt === 1) await worker.video(job, 'r04_3k', 12.4, `/players/${ZYR0}`)
      await worker.on(job, 'POST', '/fail', { reason: 'broken', error: 'CS2 did not start' })
      expect((await team()).step).toEqual(attempt < 3 ? { kind: 'waiting' } : undefined)
    }
    // Nobody looked at the others, so nothing is said about them.
    const { mates, montage } = await team()
    expect(mates).toMatchObject([{ name: 'zyr0', found: 1, plays: [{ round: 4 }] }])
    expect(montage).toBeUndefined()
    expect((await zyr0.get<WireLibrary>('/api/library')).matches).toMatchObject([{ playIds: [expect.any(String)] }])
    // The player's own plays are not touched by any of it.
    expect(await browser.get<Demo[]>('/api/demos')).toEqual([])
    expect((await browser.get<WireLibrary>('/api/library')).matches[0]).toMatchObject({ id: matchId, montage: { durationSec: 101 } })
    expect(await worker.claim(BOTH)).toBeUndefined()
    await expect.poll(() => existsSync(file)).toBe(false)
  })

  it('does not blame the demo, whose own plays came out', async () => {
    const { server, browser, worker, matchId } = await withOwnPlays()
    await worker.on(await claimed(server, BOTH), 'POST', '/fail', { reason: 'not-a-demo' })
    expect(await worker.claim(BOTH)).toBeUndefined()
    expect(await browser.get<Demo[]>('/api/demos')).toEqual([])
    expect(await browser.get(`/api/team/matches/${matchId}`)).toBeNull()
  })

  it('lets another copy of the match try after a job that failed, and only then', async () => {
    const { server, worker, match } = await withOwnPlays()
    await worker.on(await claimed(server, BOTH), 'POST', '/fail', { reason: 'broken', again: false })
    const zyr0 = await signedIn(server, ZYR0, 'zyr0')
    await zyr0.upload(demoFile())
    await worker.work(await claimed(server), match)
    const job = await claimed(server, BOTH)
    expect(job).toMatchObject({ kind: 'team', player: { steamId: ZYR0 } })
    expect(await worker.mate(job, FROSTBYTE, match)).toMatchObject({ goOn: false })
    await worker.teamWork(job, match, PLAYS)
    const { matches } = await zyr0.get<WireLibrary>('/api/library')
    expect((await zyr0.get<MatchTeam>(`/api/team/matches/${matches[0]?.id}`)).montage?.players).toEqual(['zyr0', 'frostbyte', 'kapa', 'mihu'])
  })

  it('takes only what belongs to that teammate', async () => {
    const { server, worker, match } = await withOwnPlays()
    const job = await claimed(server, BOTH)
    const bytes = Buffer.from('abc')
    const send = async (address: string) => (await worker.on(job, 'PUT', `${address}?offset=0&size=3`, bytes)).status
    expect(await send(`/players/${MIHU}/videos/r02_3k/wide`)).toBe(404)
    expect((await worker.on(job, 'PUT', `/players/${MIHU}/match`, { ...matchOfFive(), plays: PLAYS[MIHU] })).status).toBe(400)
    expect((await worker.on(job, 'PUT', `/players/${MIHU}/match`, { ...match, team: [], plays: PLAYS[MIHU] })).status).toBe(400)
    expect((await worker.on(job, 'PUT', `/players/${FROSTBYTE}/match`, match)).status).toBe(400)
    await worker.on(job, 'PUT', `/players/${MIHU}/match`, { ...match, plays: PLAYS[MIHU] })
    expect(await send(`/players/${MIHU}/videos/r02_3k/wide`)).toBe(200)
    expect(await send(`/players/${MIHU}/videos/r04_3k/wide`)).toBe(404)
    expect(await send(`/players/${ZYR0}/videos/r04_3k/wide`)).toBe(404)
  })

  it('sweeps up demo files nobody needs any more', async () => {
    const { server, file, worker, match } = await withOwnPlays()
    const [stray = '', notOurs = ''] = ['nobodysdemo1', 'mine.dem'].map((name) => path.join(server.dataDir, 'demos', name))
    for (const one of [stray, notOurs]) writeFileSync(one, 'x')
    await server.services.sweep()
    await expect.poll(() => existsSync(stray)).toBe(false)
    // This one still waits for the teammates' turn, and that one was never the site's.
    expect([existsSync(file), existsSync(notOurs)]).toEqual([true, true])
    await worker.teamWork(await claimed(server, BOTH), match, PLAYS)
    await expect.poll(() => existsSync(file)).toBe(false)
  })
})

describe('a database from before teammates', () => {
  it('knows that everyone in it has signed in', () => {
    const db = new Database(':memory:')
    migrate(db, migrations.slice(0, 1))
    db.exec(`INSERT INTO players (id, handle, steam_id, name, created_at) VALUES ('a', 'frostbyte', '${FROSTBYTE}', 'frostbyte', '2026-12-01T00:00:00.000Z')`)
    migrate(db, migrations)
    expect(db.prepare('SELECT joined_at FROM players').get()).toEqual({ joined_at: '2026-12-01T00:00:00.000Z' })
  })
})
