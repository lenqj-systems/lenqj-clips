import { mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import type { Claim, Invite, MadeTeam, OwnMontage, PublicVideoPage, TeamCandidates, WaitingInvite, WireLibrary, WireTeam } from '../src/contract.ts'
import type { MatchFacts } from '../src/games/facts.ts'
import { DAY, MINUTE } from '../src/lib/clock.ts'
import { BOTH, FIVE, matchOfFive, PLAYS, withOwnPlays, withTeam } from './five.ts'
import { claimed, D4N, demoFile, FROSTBYTE, heard, KAPA, MIHU, row, signedIn, startServer, status, ZYR0, type Browser, type TestServer } from './server.ts'

const NAMES = { [ZYR0]: 'zyr0', [MIHU]: 'mihu', [KAPA]: 'kapa', [D4N]: 'd4n' }
const FIVE_NUMBERS = { openingWon: 3, openingLost: 1, clutchesWon: 1, clutches: 2, flashAssists: 4 }

/** Puts one more match of the player's on the site, with nobody's plays but theirs. */
async function another(server: TestServer, browser: Browser, change: Partial<MatchFacts> = {}): Promise<MatchFacts> {
  const match = matchOfFive(change)
  await browser.upload(demoFile())
  const worker = server.worker()
  await worker.work(await claimed(server), match)
  await worker.teamWork(await claimed(server, BOTH), match, {})
  return match
}

const teamOf = async (browser: Browser): Promise<WireTeam> => {
  const team = await browser.get<WireTeam | null>('/api/team')
  if (!team) throw new Error('there is no team')
  return team
}

/** Makes a team of the player and the people of their matches with these names. */
async function makeTeam(browser: Browser, names: readonly string[], change: object = {}): Promise<Response> {
  const { candidates } = await browser.get<TeamCandidates>('/api/team/candidates')
  const players = candidates.filter((one) => names.includes(one.name)).map((one) => one.id)
  return browser.send('POST', '/api/team', { name: 'Late Round', tag: '', players, ...change })
}

/** frostbyte's team out of the demo of the five, with zyr0, mihu and kapa asked in. d4n is in none. */
async function withInvites() {
  const made = await withTeam()
  const { server, browser } = made
  const { invites } = (await (await makeTeam(browser, ['zyr0', 'mihu', 'kapa'])).json()) as MadeTeam
  const codeOf = (name: string) => invites.find((invite) => invite.name === name)?.code ?? ''
  /** Signs someone in, and has them take their invite. */
  const join = async (steamId: keyof typeof NAMES) => {
    const joining = await signedIn(server, steamId, NAMES[steamId] ?? '')
    const answer = await joining.send('POST', `/api/invites/${codeOf(NAMES[steamId] ?? '')}/accept`)
    if (answer.status !== 204) throw new Error(`${steamId} did not get in: ${await answer.text()}`)
    return joining
  }
  return { ...made, codeOf, join }
}

const refusal = async (answer: Response) => [answer.status, ((await answer.json()) as { error: { code: string } }).error.code]

describe('making a team', () => {
  it('starts from the people the player was with, those they were with most first', async () => {
    const { server, browser } = await withTeam()
    await signedIn(server, KAPA, 'kapa.')
    const two = [row(FROSTBYTE, 'frostbyte', 20, 10), row(D4N, 'd4nny', 12, 12), row(KAPA, 'kapa', 11, 12), row('0', 'BOT Kyle', 2, 9)]
    await another(server, browser, { team: two, score: { us: 5, them: 13 }, playedOn: '2026-12-21T18:00:00.000Z' })
    await another(server, browser, { team: two.slice(0, 2), playedOn: '2026-10-02T18:00:00.000Z' })

    const answer = await browser.get<TeamCandidates>('/api/team/candidates')
    const { you, candidates, matches } = answer
    expect(you).toMatchObject({ name: 'frostbyte' })
    // Under the name of the newest demo, or the one they have here. No bot, and nobody from the other side.
    expect(candidates.map(({ name, together, onPlatform }) => [name, together, onPlatform])).toEqual([
      ['d4nny', 3, false],
      ['kapa.', 2, true],
      ['zyr0', 1, false],
      ['mihu', 1, false],
    ])
    const [d4n, kapa, zyr0, mihu] = candidates.map(({ id }) => id)
    // The last 30 days, with who was there and how many plays each of them has.
    expect(matches.map(({ won, plays }) => [won, plays])).toEqual([
      [false, { [you.id]: 2, [d4n ?? '']: 0, [kapa ?? '']: 0 }],
      [true, { [you.id]: 2, [d4n ?? '']: 0, [kapa ?? '']: 1, [zyr0 ?? '']: 2, [mihu ?? '']: 3 }],
    ])
    expect(JSON.stringify(answer)).not.toContain('7656119')
  })

  it('asks the others in: who is here finds the invite, the rest get a link', async () => {
    const { server, browser } = await withTeam()
    const zyr0 = await signedIn(server, ZYR0, 'zyr0')
    expect(await browser.get('/api/team')).toBeNull()
    const said = heard(server, ZYR0)
    const answer = await makeTeam(browser, ['zyr0', 'mihu'], { name: '  Late   Round ' })
    expect(answer.status).toBe(201)
    const made = (await answer.json()) as MadeTeam
    expect(made).toEqual({
      team: { name: 'Late Round', tag: 'LTR' },
      invites: [
        { name: 'zyr0', sent: true },
        { name: 'mihu', sent: false, code: expect.stringMatching(/^[a-z0-9]{20}$/) },
      ],
    })
    expect(said).toEqual(['team'])

    const team = await teamOf(browser)
    expect(team).toMatchObject({ name: 'Late Round', tag: 'LTR', lead: true, inviteCode: expect.stringMatching(/^[a-z0-9]{20}$/) })
    expect(team.members).toMatchObject([
      { name: 'frostbyte', you: true, status: 'joined', handle: 'frostbyte' },
      { name: 'zyr0', you: false, status: 'invited', handle: 'zyr0', inviteCode: expect.any(String) },
      { name: 'mihu', you: false, status: 'invited', inviteCode: made.invites[1]?.code },
    ])
    // Who never signed in has no page here.
    expect(team.members[2]).not.toHaveProperty('handle')
    expect(await zyr0.get<WaitingInvite[]>('/api/team/invites')).toEqual([
      { code: team.members[1]?.inviteCode, team: { name: 'Late Round', tag: 'LTR' }, members: [{ name: 'frostbyte' }], record: { won: 1, lost: 0, drawn: 0 } },
    ])
    expect(await zyr0.get('/api/team')).toBeNull()
  })

  it('takes the tag as typed, in capitals without accents', async () => {
    const { browser } = await withTeam()
    const answer = await makeTeam(browser, ['zyr0', 'mihu'], { name: 'Băieții', tag: 'băie-ți' })
    expect(((await answer.json()) as MadeTeam).team).toEqual({ name: 'Băieții', tag: 'BAIE' })
  })

  it('is refused without a name, a tag, enough people, or people the player knows', async () => {
    const { server, browser } = await withTeam()
    const invalid = [400, 'invalid']
    expect(await refusal(await makeTeam(browser, ['zyr0', 'mihu'], { name: ' ' }))).toEqual(invalid)
    expect(await refusal(await makeTeam(browser, ['zyr0', 'mihu'], { name: 'x'.repeat(25) }))).toEqual(invalid)
    expect(await refusal(await makeTeam(browser, ['zyr0', 'mihu'], { name: '狼' }))).toEqual(invalid)
    expect(await refusal(await makeTeam(browser, ['zyr0']))).toEqual(invalid)
    const { candidates } = await browser.get<TeamCandidates>('/api/team/candidates')
    const [one = { id: '' }] = candidates
    expect(await refusal(await makeTeam(browser, [], { players: [one.id, one.id] }))).toEqual(invalid)
    expect(await refusal(await makeTeam(browser, [], { players: [one.id, 'somebody'] }))).toEqual(invalid)
    // Someone else's id for the same person is worth nothing.
    const zyr0 = await signedIn(server, ZYR0, 'zyr0')
    const theirs = await zyr0.get<TeamCandidates>('/api/team/candidates')
    expect(theirs.candidates.map(({ id }) => id).some((id) => candidates.some((other) => other.id === id))).toBe(false)
    expect(await browser.get('/api/team')).toBeNull()
    expect(await refusal(await server.browser().send('POST', '/api/team', {}))).toEqual([401, 'sign-in'])
  })

  it('is for who has no team', async () => {
    const { browser } = await withInvites()
    expect(await refusal(await makeTeam(browser, ['d4n', 'zyr0']))).toEqual([409, 'in-a-team'])
    expect((await teamOf(browser)).members).toHaveLength(4)
  })
})

describe('a team’s matches', () => {
  it('are the ones with three or more of them, in the last 30 days', async () => {
    const { server, browser } = await withTeam()
    const two = [row(FROSTBYTE, 'frostbyte', 20, 10), row(MIHU, 'mihu', 12, 12), row(D4N, 'd4n', 11, 12)]
    await another(server, browser, { team: two, playedOn: '2026-12-21T18:00:00.000Z' })
    await another(server, browser, { playedOn: '2026-12-22T09:00:00.000Z', score: { us: 9, them: 13 } })
    await another(server, browser, { playedOn: '2026-11-22T11:00:00.000Z' })
    await makeTeam(browser, ['zyr0', 'mihu', 'kapa'])
    // The newest first. d4n is not asked in, so the one with mihu and d4n is not theirs.
    expect((await teamOf(browser)).matches.map(({ playedOn }) => playedOn)).toEqual(['2026-12-22T09:00:00.000Z', '2026-12-20T19:30:00.000Z'])
    server.pass(29 * DAY)
    expect((await teamOf(browser)).matches).toHaveLength(1)
  })

  it('say what the demo does, round by round and player by player', async () => {
    const rounds: MatchFacts['rounds'] = [
      { won: true, kills: 2, side: 'T', buy: 'pistol', firstKill: true },
      { won: false, kills: 0, side: 'T', buy: 'semi', firstKill: false },
      { won: true, kills: 1, side: 'CT', buy: 'force-buy' },
      { won: true, kills: 1, side: 'CT', buy: 'full', firstKill: true },
      { won: false, kills: 0 },
    ]
    const team = FIVE.map((line) => ({ ...line, ...(line.steamId === MIHU ? FIVE_NUMBERS : {}) }))
    const { browser } = await withTeam({ change: { rounds, team, score: { us: 3, them: 2 }, opponent: 'Copper Line' } })
    await makeTeam(browser, ['zyr0', 'mihu', 'kapa'])
    const answer = await teamOf(browser)
    const [match] = answer.matches
    expect(match).toMatchObject({ gameId: 'cs2', mapId: 'inferno', sourceId: 'premier', score: { us: 3, them: 2 }, opponent: { name: 'Copper Line', tag: 'CPL' } })
    expect(match?.rounds).toEqual([
      { won: true, side: 'T', buy: 'pistol', firstKill: true },
      { won: false, side: 'T', buy: 'force', firstKill: false },
      { won: true, side: 'CT', buy: 'force' },
      { won: true, side: 'CT', buy: 'full', firstKill: true },
      { won: false },
    ])
    // The team in its own order, then whoever played with them.
    expect(Object.keys(match?.lines ?? {})).toEqual(['frostbyte', 'zyr0', 'kapa', 'mihu', 'd4n'])
    expect(match?.lines['mihu']).toEqual({ name: 'mihu', kills: 14, deaths: 15, assists: 4, adr: 89, headshots: 50, kast: 74, rating: 1.23, ...FIVE_NUMBERS })
    expect(match?.lines['d4n']).toMatchObject({ kills: 9, clutches: 0, openingWon: 0 })
    expect(match?.them).toMatchObject([{ name: 'vortex', kills: 18 }])
    expect(JSON.stringify(answer)).not.toContain('7656119')
  })

  it('leave out a name that is not a team’s', async () => {
    for (const opponent of ['', 'Team A', 'COUNTER-TERRORISTS', 'team_vortex']) {
      const { browser } = await withTeam({ change: { opponent } })
      await makeTeam(browser, ['zyr0', 'mihu'])
      expect((await teamOf(browser)).matches[0]).not.toHaveProperty('opponent')
    }
  })

  it('are there once, whoever’s demo they came from, under the same address for everyone', async () => {
    const { server, browser, match, join } = await withInvites()
    const zyr0 = await join(ZYR0)
    await zyr0.upload(demoFile())
    // Their own copy of a match that is here already is not needed again.
    expect(await server.worker().claim()).toBeDefined()
    const [mine, theirs] = [await teamOf(browser), await teamOf(zyr0)]
    expect(mine.matches).toHaveLength(1)
    expect(theirs.matches.map(({ matchId }) => matchId)).toEqual(mine.matches.map(({ matchId }) => matchId))
    expect(mine.matches[0]?.matchId).toMatch(/^[0-9a-f]{12}$/)
    expect(match.checksum).not.toContain(mine.matches[0]?.matchId)
  })

  it('tell the team from a stranger with the same name', async () => {
    const lines = FIVE.map((line) => (line.steamId === D4N ? { ...line, name: 'mihu' } : line))
    const { browser } = await withTeam({ change: { team: lines } })
    const { candidates } = await browser.get<TeamCandidates>('/api/team/candidates')
    expect(candidates.map(({ name }) => name)).toEqual(['zyr0', 'kapa', 'mihu', 'mihu (2)'])
    await makeTeam(browser, ['zyr0', 'mihu (2)'])
    const { members, matches } = await teamOf(browser)
    expect(members.map(({ name }) => name)).toEqual(['frostbyte', 'zyr0', 'mihu'])
    expect(matches[0]?.lines['mihu']).toMatchObject({ kills: 9 })
    expect(matches[0]?.lines['mihu (2)']).toMatchObject({ kills: 14 })
  })
})

describe('the plays in them', () => {
  it('are for everyone who is in to watch, and only for their player to keep or post', async () => {
    const { server, browser, join } = await withInvites()
    const zyr0 = await join(ZYR0)
    const team = await teamOf(zyr0)
    // frostbyte's and their own. mihu and kapa were only asked, and zyr0 did not upload the demo.
    expect(team.matches[0]?.plays.map(({ by, round }) => [round, by])).toEqual([
      [4, 'frostbyte'],
      [4, 'zyr0'],
      [12, 'frostbyte'],
      [17, 'zyr0'],
    ])
    expect((await teamOf(browser)).matches[0]?.plays.map(({ by }) => by)).toEqual(['mihu', 'frostbyte', 'zyr0', 'mihu', 'frostbyte', 'mihu', 'zyr0', 'kapa'])

    const theirs = Object.values(team.plays).find((one) => one.by === 'frostbyte')
    expect(theirs).toMatchObject({ matchId: team.matches[0]?.matchId, best: false, title: '3K with the AK-47' })
    const file = theirs?.video?.wide ?? ''
    expect(await status(zyr0, file)).toBe(200)
    expect(await status(zyr0, theirs?.picture.src ?? '')).toBe(200)
    expect(await status(zyr0, `${file}?download`)).toBe(404)
    expect((await zyr0.send('PUT', `/api/videos/${theirs?.id}/post`, { on: true })).status).toBe(404)
    expect((await browser.send('PUT', `/api/videos/${theirs?.id}/post`, { on: true })).status).toBe(204)
    await browser.send('PUT', `/api/videos/${theirs?.id}/post`, { on: false })

    // d4n was in the match, but is not in the team.
    const d4n = await signedIn(server, D4N, 'd4n')
    for (const someone of [d4n, server.browser()]) expect(await status(someone, file)).toBe(404)
  })

  it('stay private when the match is not the team’s', async () => {
    const { server, browser, join } = await withInvites()
    const zyr0 = await join(ZYR0)
    await another(server, browser, { team: [row(FROSTBYTE, 'frostbyte', 20, 10), row(ZYR0, 'zyr0', 12, 12)], playedOn: '2026-12-21T18:00:00.000Z' })
    const { matches, plays } = await browser.get<WireLibrary>('/api/library')
    const [id = ''] = matches[0]?.playIds ?? []
    expect(matches[0]?.playedOn).toBe('2026-12-21T18:00:00.000Z')
    expect(await status(zyr0, plays[id]?.video?.wide ?? '')).toBe(404)
  })

  it('reach the team’s open pages as they come', async () => {
    const { server, browser, join } = await withInvites()
    await join(ZYR0)
    const said = heard(server, ZYR0)
    await browser.upload(demoFile())
    const worker = server.worker()
    const job = await claimed(server)
    await worker.on(job, 'PUT', '/match', matchOfFive({ playedOn: '2026-12-22T10:00:00.000Z' }))
    await worker.video(job, 'r04_3k')
    expect(new Set(said)).toEqual(new Set(['team']))
    expect((await teamOf(browser)).matches[0]).toMatchObject({ coming: true, plays: [{ by: 'frostbyte', round: 4 }] })
  })
})

describe('the montage of a team’s match', () => {
  it('is the one its demo came with, once everyone in it has their plays', async () => {
    const { server, browser, join } = await withInvites()
    const zyr0 = await join(ZYR0)
    const [own] = (await teamOf(browser)).montages
    expect(own).toMatchObject({ title: 'Inferno 13–7', by: 'frostbyte', durationSec: 128, players: ['frostbyte', 'zyr0', 'kapa', 'mihu'], waitsFor: [{ name: 'kapa' }, { name: 'mihu' }], status: { kind: 'ready', posted: false } })
    expect(own?.playIds).toHaveLength(8)
    expect(own?.matchIds).toEqual([(await teamOf(browser)).matches[0]?.matchId])

    // It shows plays of people who have not said yes to anything.
    expect((await teamOf(zyr0)).montages).toEqual([])
    const file = own?.status.kind === 'ready' ? (own.status.video?.tall ?? '') : ''
    expect(await status(zyr0, file)).toBe(404)
    await signedIn(server, KAPA, 'kapa')
    await signedIn(server, MIHU, 'mihu')
    expect((await teamOf(zyr0)).montages).toMatchObject([{ id: own?.id, by: 'frostbyte', waitsFor: [] }])
    expect(await status(zyr0, `${file}?download`)).toBe(200)
    expect(await status(await signedIn(server, D4N, 'd4n'), file)).toBe(404)

    const said = heard(server, ZYR0)
    expect((await zyr0.send('PUT', `/api/videos/${own?.id}/post`, { on: true })).status).toBe(404)
    expect((await browser.send('PUT', `/api/videos/${own?.id}/post`, { on: true })).status).toBe(204)
    expect(said).toEqual(['team'])
    expect((await teamOf(zyr0)).montages[0]).toMatchObject({ status: { posted: true }, postedAt: '2026-12-22T12:00:00.000Z' })
  })

  it('can be made of who is in, by any of them', async () => {
    const { server, browser, join } = await withInvites()
    const zyr0 = await join(ZYR0)
    const mihu = await join(MIHU)
    const matchId = (await teamOf(zyr0)).matches[0]?.matchId
    const said = heard(server, MIHU)
    const make = (someone: Browser) => someone.send('POST', '/api/team/montages', { matchId })
    expect((await make(zyr0)).status).toBe(204)
    // kapa was only asked in: their play is not for this.
    const [waiting] = (await teamOf(mihu)).montages
    expect(waiting).toMatchObject({ title: 'Inferno 13–7', by: 'zyr0', matchIds: [matchId], players: ['frostbyte', 'zyr0', 'mihu'], waitsFor: [], status: { kind: 'waiting', ahead: 0 } })
    expect(waiting?.playIds).toHaveLength(7)
    expect(await status(mihu, waiting?.picture.src ?? '')).toBe(200)
    expect(new Set(said)).toEqual(new Set(['team']))

    // One is enough, whoever asks again.
    for (const someone of [zyr0, mihu]) expect((await make(someone)).status).toBe(204)
    expect((await teamOf(zyr0)).montages).toHaveLength(1)

    const worker = server.worker()
    const job = await worker.claimMontage()
    expect(job.montage.title).toBe('Inferno 13–7 team montage')
    expect(job.plays.map(({ id }) => id)).toEqual(waiting?.playIds)
    expect((await teamOf(mihu)).montages[0]?.status).toEqual({ kind: 'making' })
    await worker.join(job)
    const [ready] = (await teamOf(mihu)).montages
    expect(ready).toMatchObject({ durationSec: 43, status: { kind: 'ready', posted: false } })
    expect(await status(mihu, `/media/${ready?.id}/wide.mp4?download`)).toBe(200)
    expect(await status(await signedIn(server, KAPA, 'kapa'), `/media/${ready?.id}/wide.mp4`)).toBe(404)

    // It is the team's, so it is not among what zyr0 made in Studio.
    expect(await zyr0.get<OwnMontage[]>('/api/studio/montages')).toEqual([])
    expect((await mihu.send('PUT', `/api/videos/${ready?.id}/post`, { on: true })).status).toBe(404)
    expect((await zyr0.send('PUT', `/api/videos/${ready?.id}/post`, { on: true })).status).toBe(204)
    expect(await server.browser().get<PublicVideoPage>(`/api/videos/${ready?.id}`)).toMatchObject({
      video: { title: 'Inferno 13–7 team montage', facts: ['Team montage', '7 plays'], owner: { name: 'zyr0' } },
    })
    // frostbyte's demo came with one that has kapa in it too.
    expect((await teamOf(browser)).montages.map(({ by }) => by).sort()).toEqual(['frostbyte', 'zyr0'])
  })

  it('can be made without those its demo’s own waits for, who may never come', async () => {
    const { server, browser, join } = await withInvites()
    await join(ZYR0)
    const { matches, montages } = await teamOf(browser)
    // Their links are at hand for whoever uploaded it.
    const links = montages[0]?.waitsFor.map(({ claimCode }) => claimCode) ?? []
    const open = await Promise.all(links.map((code) => server.browser().get<Claim>(`/api/claims/${code}`)))
    expect(open).toMatchObject([
      { name: 'kapa', state: 'open' },
      { name: 'mihu', state: 'open' },
    ])
    for (let times = 0; times < 2; times += 1) expect((await browser.send('POST', '/api/team/montages', { matchId: matches[0]?.matchId })).status).toBe(204)
    expect((await teamOf(browser)).montages).toMatchObject([
      { by: 'frostbyte', players: ['frostbyte', 'zyr0'], waitsFor: [], status: { kind: 'waiting' } },
      { id: montages[0]?.id, waitsFor: [{ name: 'kapa' }, { name: 'mihu' }] },
    ])
  })

  it('needs plays of two who are in, and a match of theirs', async () => {
    const { server, browser, join } = await withInvites()
    await another(server, browser, { playedOn: '2026-12-21T18:00:00.000Z' })
    const zyr0 = await join(ZYR0)
    const { matches } = await teamOf(zyr0)
    const make = (matchId: unknown) => zyr0.send('POST', '/api/team/montages', { matchId })
    expect(await refusal(await make(matches[0]?.matchId))).toEqual([400, 'invalid'])
    expect(await refusal(await make('nothing'))).toEqual([404, 'not-found'])
    const d4n = await signedIn(server, D4N, 'd4n')
    expect(await refusal(await d4n.send('POST', '/api/team/montages', { matchId: matches[1]?.matchId }))).toEqual([404, 'not-found'])
  })

  it('is not made while the demo’s own is on its way', async () => {
    const { server, browser, join } = await withInvites()
    const zyr0 = await join(ZYR0)
    const match = matchOfFive({ playedOn: '2026-12-22T10:00:00.000Z' })
    await browser.upload(demoFile())
    const worker = server.worker()
    await worker.work(await claimed(server), match)
    const job = await claimed(server, BOTH)
    await worker.mate(job, ZYR0, { ...match, plays: PLAYS[ZYR0] ?? [] })
    const { matches } = await teamOf(zyr0)
    expect(matches[0]).toMatchObject({ coming: true })
    expect((await zyr0.send('POST', '/api/team/montages', { matchId: matches[0]?.matchId })).status).toBe(204)
    expect((await teamOf(zyr0)).montages).toEqual([])
    await worker.video(job, 'team', 60)
    await worker.on(job, 'POST', '/done')
    expect((await teamOf(zyr0)).matches[0]).not.toHaveProperty('coming')
    expect((await teamOf(zyr0)).montages).toMatchObject([{ by: 'frostbyte', players: ['frostbyte', 'zyr0'] }])
  })

  it('that failed is for its maker to try again', async () => {
    const { server, join } = await withInvites()
    const zyr0 = await join(ZYR0)
    const mihu = await join(MIHU)
    const matchId = (await teamOf(zyr0)).matches[0]?.matchId
    await zyr0.send('POST', '/api/team/montages', { matchId })
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const job = await server.worker().claimMontage()
      await server.worker().on(job, 'POST', '/fail', { reason: 'broken' })
    }
    const [failed] = (await teamOf(zyr0)).montages
    expect(failed?.status).toEqual({ kind: 'failed' })
    expect((await teamOf(mihu)).montages).toEqual([])
    expect((await mihu.send('POST', `/api/team/montages/${failed?.id}/retry`)).status).toBe(404)
    expect((await zyr0.send('POST', `/api/team/montages/${failed?.id}/retry`)).status).toBe(204)
    expect((await teamOf(mihu)).montages).toMatchObject([{ id: failed?.id, status: { kind: 'waiting' } }])
  })
})

describe('an invite to a team', () => {
  it('shows its player who is in, how the team does and their best plays', async () => {
    const { server, browser, codeOf } = await withInvites()
    await another(server, browser, { playedOn: '2026-12-21T18:00:00.000Z', score: { us: 7, them: 13 } })
    await another(server, browser, { playedOn: '2026-12-21T20:00:00.000Z', score: { us: 12, them: 12 } })
    const visitor = server.browser()
    const code = codeOf('mihu')
    const invite = await visitor.get<Invite>(`/api/invites/${code}`)
    expect(invite).toMatchObject({
      code,
      team: { name: 'Late Round', tag: 'LTR' },
      name: 'mihu',
      members: [{ name: 'frostbyte' }],
      record: { won: 1, lost: 1, drawn: 1 },
      playCount: 3,
      plays: [{ by: 'mihu', round: 9, title: 'Ace with the AK-47' }, { round: 2 }, { round: 12 }],
      accepted: false,
    })
    expect(invite).not.toHaveProperty('blocked')
    const [best] = invite.plays
    expect(invite.matches[best?.matchId ?? '']).toEqual({ id: best?.matchId, gameId: 'cs2', mapId: 'inferno', sourceId: 'premier', playedOn: '2026-12-20T19:30:00.000Z', score: { us: 13, them: 7 } })
    expect(JSON.stringify(invite)).not.toContain('7656119')

    // The code opens these plays, to watch, and nobody else's.
    const file = best?.video?.wide ?? ''
    expect(await status(visitor, file)).toBe(200)
    expect(await status(visitor, `${file}&download`)).toBe(404)
    expect(await status(visitor, file.replace(code, codeOf('zyr0')))).toBe(404)
    const { plays } = await teamOf(browser)
    const kapas = Object.values(plays).find((one) => one.by === 'kapa')
    expect(await status(visitor, `${kapas?.video?.wide}?code=${code}`)).toBe(404)
    expect(await status(visitor, '/api/invites/nothing')).toBe(404)
  })

  it('lets its player in, and is over for everyone else', async () => {
    const { server, browser, codeOf, join } = await withInvites()
    const code = codeOf('mihu')
    const before = await server.browser().get<Invite>(`/api/invites/${code}`)
    const said = heard(server, FROSTBYTE)
    const mihu = await join(MIHU)
    expect(said).toContain('team')
    expect((await teamOf(browser)).members.map(({ name, status: is }) => [name, is])).toEqual([
      ['frostbyte', 'joined'],
      ['zyr0', 'invited'],
      ['kapa', 'invited'],
      ['mihu', 'joined'],
    ])
    expect((await teamOf(browser)).members[3]).not.toHaveProperty('inviteCode')
    expect(await teamOf(mihu)).toMatchObject({ lead: false, members: [{ name: 'frostbyte', you: false }, {}, {}, { name: 'mihu', you: true }] })

    // Their own link still knows them, and taking it again changes nothing.
    expect(await mihu.get<Invite>(`/api/invites/${code}`)).toMatchObject({ accepted: true, plays: [{ video: { wide: expect.stringMatching(/wide\.mp4$/) } }, {}, {}] })
    expect((await mihu.send('POST', `/api/invites/${code}/accept`)).status).toBe(204)
    expect(await status(server.browser(), `/api/invites/${code}`)).toBe(404)
    expect(await status(server.browser(), before.plays[0]?.video?.wide ?? '')).toBe(404)
  })

  it('is for one person; the team’s own link is for anyone', async () => {
    const { server, browser, codeOf } = await withInvites()
    const d4n = await signedIn(server, D4N, 'd4n')
    const code = codeOf('mihu')
    expect(await d4n.get<Invite>(`/api/invites/${code}`)).toMatchObject({ name: 'mihu', accepted: false, blocked: 'not-yours' })
    expect(await refusal(await d4n.send('POST', `/api/invites/${code}/accept`))).toEqual([409, 'not-yours'])
    expect(await refusal(await d4n.send('POST', `/api/invites/${code}/decline`))).toEqual([404, 'not-found'])

    const { inviteCode } = await teamOf(browser)
    const open = await d4n.get<Invite>(`/api/invites/${inviteCode}`)
    expect(open).toMatchObject({ accepted: false, plays: [], playCount: 0 })
    expect(open).not.toHaveProperty('name')
    expect(await refusal(await server.browser().send('POST', `/api/invites/${inviteCode}/accept`))).toEqual([401, 'sign-in'])
    expect((await d4n.send('POST', `/api/invites/${inviteCode}/accept`)).status).toBe(204)
    // Who was asked by name takes that place with either link.
    const kapa = await signedIn(server, KAPA, 'kapa')
    expect((await kapa.send('POST', `/api/invites/${inviteCode}/accept`)).status).toBe(204)
    expect((await teamOf(browser)).members.map(({ name, status: is }) => [name, is])).toEqual([
      ['frostbyte', 'joined'],
      ['zyr0', 'invited'],
      ['kapa', 'joined'],
      ['mihu', 'invited'],
      ['d4n', 'joined'],
    ])
  })

  it('waits for who is in another team, and for room', async () => {
    const { server, browser, codeOf } = await withInvites()
    const zyr0 = await signedIn(server, ZYR0, 'zyr0')
    await makeTeam(zyr0, ['frostbyte', 'd4n'], { name: 'Copper' })
    const code = codeOf('zyr0')
    expect(await zyr0.get<Invite>(`/api/invites/${code}`)).toMatchObject({ blocked: 'in-a-team' })
    expect(await refusal(await zyr0.send('POST', `/api/invites/${code}/accept`))).toEqual([409, 'in-a-team'])
    expect(await zyr0.get('/api/team/invites')).toEqual([])
    // frostbyte has a team, so there is nothing to answer.
    expect(await browser.get('/api/team/invites')).toEqual([])

    const { inviteCode } = await teamOf(browser)
    for (let index = 0; index < 6; index += 1) {
      const sub = await signedIn(server, `7656119800000002${index}`, `sub ${index}`)
      expect((await sub.send('POST', `/api/invites/${inviteCode}/accept`)).status).toBe(204)
    }
    const late = await signedIn(server, '76561198000000030', 'late')
    expect(await late.get<Invite>(`/api/invites/${inviteCode}`)).toMatchObject({ blocked: 'team-full' })
    expect(await refusal(await late.send('POST', `/api/invites/${inviteCode}/accept`))).toEqual([409, 'team-full'])
    // A place that was kept for someone is still theirs.
    const mihu = await signedIn(server, MIHU, 'mihu')
    expect((await mihu.send('POST', `/api/invites/${codeOf('mihu')}/accept`)).status).toBe(204)
  })

  it('can be turned down', async () => {
    const { server, browser, codeOf } = await withInvites()
    const zyr0 = await signedIn(server, ZYR0, 'zyr0')
    const said = heard(server, FROSTBYTE)
    expect((await zyr0.send('POST', `/api/invites/${codeOf('zyr0')}/decline`)).status).toBe(204)
    expect(said).toEqual(['team'])
    expect(await zyr0.get('/api/team/invites')).toEqual([])
    expect((await teamOf(browser)).members.map(({ name }) => name)).toEqual(['frostbyte', 'kapa', 'mihu'])
    expect(await status(zyr0, `/api/invites/${codeOf('zyr0')}`)).toBe(404)
  })

  it('says in a chat who it is for, and stays out of search engines', async () => {
    const { server, browser, codeOf, join } = await withInvites()
    mkdirSync(server.config.siteDir, { recursive: true })
    writeFileSync(path.join(server.config.siteDir, 'index.html'), '<html><head></head></html>')
    const page = async (code: string) => (await server.browser().send('GET', `/team/join/${code}`)).text()
    await join(ZYR0)
    const sent = await page(codeOf('mihu'))
    expect(sent).toContain('<meta property="og:title" content="mihu, join Late Round" />')
    expect(sent).toContain('<meta property="og:description" content="frostbyte and zyr0 are in" />')
    expect(sent).toContain('<meta name="robots" content="noindex" />')
    expect(await page((await teamOf(browser)).inviteCode)).toContain('content="Join Late Round"')
    for (const code of [codeOf('zyr0'), 'nothing']) {
      expect(await page(code)).toContain('noindex')
      expect(await page(code)).not.toContain('og:title')
    }
  })
})

describe('leaving a team', () => {
  it('takes what the player made with them, and passes the team on', async () => {
    const { server, browser, join } = await withInvites()
    const zyr0 = await join(ZYR0)
    server.pass(MINUTE)
    const mihu = await join(MIHU)
    const { matches, plays } = await teamOf(zyr0)
    await zyr0.send('POST', '/api/team/montages', { matchId: matches[0]?.matchId })
    await server.worker().join(await server.worker().claimMontage())
    const theirs = Object.values(plays).find((one) => one.by === 'zyr0')
    expect(await status(mihu, theirs?.video?.wide ?? '')).toBe(200)

    // frostbyte has been in longest; after them it is zyr0, then mihu.
    expect((await browser.send('POST', '/api/team/leave')).status).toBe(204)
    expect(await browser.get('/api/team')).toBeNull()
    expect([(await teamOf(zyr0)).lead, (await teamOf(mihu)).lead]).toEqual([true, false])
    const [made] = (await teamOf(mihu)).montages
    expect(made).toMatchObject({ by: 'zyr0' })

    expect((await zyr0.send('POST', '/api/team/leave')).status).toBe(204)
    expect((await teamOf(mihu)).lead).toBe(true)
    expect((await teamOf(mihu)).montages).toEqual([])
    for (const file of [theirs?.video?.wide ?? '', `/media/${made?.id}/wide.mp4`]) expect(await status(mihu, file)).toBe(404)
    expect(await zyr0.get<OwnMontage[]>('/api/studio/montages')).toMatchObject([{ id: made?.id, status: { kind: 'ready' } }])
    expect(await status(zyr0, `/media/${made?.id}/wide.mp4?download`)).toBe(200)

    // The last one out ends it, invites and all.
    const kapa = await signedIn(server, KAPA, 'kapa')
    expect(await kapa.get<WaitingInvite[]>('/api/team/invites')).toHaveLength(1)
    expect((await mihu.send('POST', '/api/team/leave')).status).toBe(204)
    expect(await kapa.get('/api/team/invites')).toEqual([])
    expect(await refusal(await mihu.send('POST', '/api/team/leave'))).toEqual([404, 'not-found'])
  })

  it('is also up to who looks after it, for anyone else', async () => {
    const { server, browser, codeOf, join } = await withInvites()
    const zyr0 = await join(ZYR0)
    const { members, inviteCode } = await teamOf(browser)
    const idOf = (name: string) => members.find((member) => member.name === name)?.id ?? ''
    expect(members.map(({ id }) => id).join()).not.toMatch(/7656119/)
    const remove = (someone: Browser, name: string) => someone.send('DELETE', `/api/team/members/${idOf(name)}`)
    expect(await refusal(await remove(zyr0, 'mihu'))).toEqual([404, 'not-found'])

    // An invite that is taken back opens nothing. The team's link stays: it is not what mihu had.
    expect((await remove(browser, 'mihu')).status).toBe(204)
    expect(await status(server.browser(), `/api/invites/${codeOf('mihu')}`)).toBe(404)
    expect((await teamOf(browser)).inviteCode).toBe(inviteCode)

    const said = heard(server, ZYR0)
    expect((await remove(browser, 'zyr0')).status).toBe(204)
    expect(said).toContain('team')
    expect(await zyr0.get('/api/team')).toBeNull()
    expect((await teamOf(browser)).members.map(({ name }) => name)).toEqual(['frostbyte', 'kapa'])
    // zyr0 knew the team's link, so there is a new one.
    expect(await refusal(await zyr0.send('POST', `/api/invites/${inviteCode}/accept`))).toEqual([404, 'not-found'])
    expect((await teamOf(browser)).inviteCode).not.toBe(inviteCode)
  })
})

describe('a player’s own match', () => {
  it('keeps the numbers of a team to itself', async () => {
    const { browser, matchId } = await withOwnPlays({ change: { rounds: [{ won: true, kills: 2, side: 'T', buy: 'full', firstKill: true }], team: FIVE.map((line) => ({ ...line, ...FIVE_NUMBERS })) } })
    const detail = await browser.get<{ rounds: object[]; team: object[] }>(`/api/stats/matches/${matchId}`)
    expect(detail.rounds).toEqual([{ won: true, kills: 2 }])
    expect(Object.keys(detail.team[0] ?? {}).sort()).toEqual(['adr', 'assists', 'deaths', 'headshots', 'kast', 'kills', 'name', 'rating', 'you'])
    expect(JSON.stringify(detail)).not.toContain('7656119')
  })
})

/** Nothing here is about anyone but the player: a server without them has no answer. */
it('a visitor has no team', async () => {
  const server = startServer()
  for (const address of ['/api/team', '/api/team/candidates', '/api/team/invites']) expect(await status(server.browser(), address)).toBe(401)
  const lonely = await signedIn(server, FROSTBYTE, 'frostbyte')
  expect(await lonely.get('/api/team')).toBeNull()
  expect(await lonely.get<TeamCandidates>('/api/team/candidates')).toEqual({ you: { id: expect.any(String), name: 'frostbyte' }, candidates: [], matches: [] })
})
