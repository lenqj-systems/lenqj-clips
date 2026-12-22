import { describe, expect, it } from 'vitest'
import type { MatchStatsDetail, StatsOverview, WireLibrary } from '../src/contract.ts'
import { demoFile, facts, FROSTBYTE, playerWithMatch, startServer, ZYR0 } from './server.ts'

describe('stats', () => {
  it('add up the matches in the library', async () => {
    const server = startServer()
    const { browser } = await playerWithMatch(server)
    const more = [
      { map: 'de_inferno', score: { us: 5, them: 13 }, playedOn: '2026-12-21T19:00:00Z' },
      { map: 'workshop/3070284539/de_cache', score: { us: 12, them: 12 }, playedOn: '2026-12-19T19:00:00Z' },
    ]
    for (const change of more) {
      await browser.upload(demoFile())
      const job = await server.worker().claim()
      if (job) await server.worker().work(job, facts(change))
    }
    const library = await browser.get<WireLibrary>('/api/library')
    const overview = await browser.get<StatsOverview>('/api/stats/overview/cs2')
    expect(library.matches.map((match) => match.playedOn.slice(0, 10))).toEqual(['2026-12-21', '2026-12-20', '2026-12-19'])
    expect(overview.matchIds).toEqual(library.matches.map((match) => match.id))
    expect(overview.summary).toMatchObject({ matches: 3, rounds: 62, kd: 2, rating: 1.23, adr: 89, headshots: 50 })
    expect(overview.maps).toEqual([
      { mapId: 'inferno', matches: 2, won: 1, lost: 1 },
      { mapId: 'cache', matches: 1, won: 0, lost: 0 },
    ])
    expect(overview.weapons).toEqual([
      { weapon: 'AK-47', kills: 42 },
      { weapon: 'M4A1-S', kills: 30 },
    ])
    expect(overview.bestPlayIds).toHaveLength(6)
    expect(library.plays[overview.bestPlayIds[0] ?? '']?.tag).toBe('Ace')
    expect(overview.trust).toBeUndefined()
  })

  it('show one match in full, to its player only', async () => {
    const server = startServer()
    const { browser, match } = await playerWithMatch(server)
    const detail = await browser.get<MatchStatsDetail>(`/api/stats/matches/${match.id}`)
    expect(detail.rounds).toHaveLength(20)
    expect(detail.team).toMatchObject([
      { name: 'frostbyte', you: true, kills: 24, headshots: 50, adr: 89, kast: 74, rating: 1.23 },
      { name: 'mihu', you: false },
    ])
    expect(detail.opponents).toMatchObject([{ name: 'vortex', you: false }])
    // Nobody needs the others' Steam accounts.
    expect(JSON.stringify(detail)).not.toMatch(/7656119/)

    const other = server.browser()
    await other.signIn(ZYR0, 'zyr0')
    expect((await other.send('GET', `/api/stats/matches/${match.id}`)).status).toBe(404)
  })

  it('are not there before the first match', async () => {
    const browser = startServer().browser()
    await browser.signIn(FROSTBYTE, 'frostbyte')
    expect((await browser.send('GET', '/api/stats/overview/cs2')).status).toBe(404)
  })
})

describe('new plays', () => {
  it('stop being new once the player looked', async () => {
    const { browser, match } = await playerWithMatch(startServer())
    expect((await browser.get<WireLibrary>('/api/library')).matches[0]?.isNew).toBe(true)
    expect((await browser.send('POST', `/api/library/${match.id}/seen`)).status).toBe(204)
    expect((await browser.get<WireLibrary>('/api/library')).matches[0]?.isNew).toBe(false)
    expect((await browser.send('POST', '/api/library/not-mine/seen')).status).toBe(404)
  })
})
