import { describe, expect, it } from 'vitest'
import { DAY } from '../src/lib/clock.ts'
import { FROSTBYTE, startServer, ZYR0 } from './server.ts'

describe('signing in', () => {
  it('goes through Steam and comes back to the page it started from', async () => {
    const browser = startServer().browser()
    expect(await browser.get('/api/session')).toBeNull()
    const back = await browser.signIn(FROSTBYTE, 'frostbyte', '/stats?x=1')
    expect(back.status).toBe(302)
    expect(back.headers.get('location')).toBe('/stats?x=1')
    expect(await browser.get('/api/session')).toEqual({ player: { id: 'frostbyte', name: 'frostbyte' }, linked: [] })
  })

  it('sends the player to an address on this site only', async () => {
    const browser = startServer().browser()
    for (const next of ['https://evil.test/', '//evil.test', '/\\evil.test', '/\t/evil.test', 'evil']) {
      const back = await browser.signIn(FROSTBYTE, 'frostbyte', next)
      expect(back.headers.get('location'), next).toBe('/')
    }
  })

  it('takes an answer only in the browser that asked for it, and only once', async () => {
    const server = startServer()
    const asked = server.browser()
    const answer = await asked.steamAnswer(FROSTBYTE)

    const other = server.browser()
    expect((await other.send('GET', answer)).headers.get('location')).toBe('/sign-in?failed=steam&next=%2Fplays')
    expect(await other.get('/api/session')).toBeNull()

    const started = asked.cookies.get('lenqj-sign-in') ?? ''
    expect((await asked.send('GET', answer)).headers.get('location')).toBe('/plays')
    await asked.send('DELETE', '/api/session')
    asked.cookies.set('lenqj-sign-in', started)
    expect((await asked.send('GET', answer)).headers.get('location')).toContain('failed=steam')
  })

  it('says so when Steam does not confirm', async () => {
    const browser = startServer().browser()
    const answer = new URL(await browser.steamAnswer(FROSTBYTE), 'http://localhost')
    answer.searchParams.delete('steamId')
    expect((await browser.send('GET', answer.pathname + answer.search)).headers.get('location')).toContain('failed=steam')
  })

  it('ends when the player signs out', async () => {
    const browser = startServer().browser()
    await browser.signIn(FROSTBYTE, 'frostbyte')
    const kept = new Map(browser.cookies)
    expect((await browser.send('DELETE', '/api/session')).status).toBe(204)
    expect(browser.cookies.size).toBe(0)
    // The cookie is worth nothing now, wherever a copy of it is.
    for (const [name, value] of kept) browser.cookies.set(name, value)
    expect(await browser.get('/api/session')).toBeNull()
  })

  it('lasts 30 days from the last visit', async () => {
    const server = startServer()
    const browser = server.browser()
    await browser.signIn(FROSTBYTE, 'frostbyte')
    server.pass(20 * DAY)
    expect(await browser.get('/api/session')).not.toBeNull()
    server.pass(20 * DAY)
    expect(await browser.get('/api/session')).not.toBeNull()
    server.pass(31 * DAY)
    expect(await browser.get('/api/session')).toBeNull()
  })

  it('keeps cookies away from scripts, and from plain http once the site has https', async () => {
    const plain = startServer().browser()
    const start = await plain.send('GET', '/auth/steam')
    expect(start.headers.getSetCookie()[0]).toMatch(/^lenqj-sign-in=.*HttpOnly.*SameSite=Lax/)

    const secure = startServer({ PUBLIC_URL: 'https://lenqj.test' }).browser()
    const back = await secure.signIn(FROSTBYTE, 'frostbyte')
    const session = back.headers.getSetCookie().find((cookie) => cookie.startsWith('__Host-lenqj='))
    expect(session).toMatch(/Path=\/;.*HttpOnly.*Secure.*SameSite=Lax/)
    expect(await secure.get('/api/session')).not.toBeNull()
  })

  it('follows a new name on Steam, and keeps the address of the page', async () => {
    const browser = startServer().browser()
    await browser.signIn(FROSTBYTE, 'frostbyte')
    await browser.signIn(FROSTBYTE, 'FROST')
    expect(await browser.get('/api/session')).toMatchObject({ player: { id: 'frostbyte', name: 'FROST' } })
  })

  it('gives everyone an address of their own', async () => {
    const server = startServer()
    const handles = []
    for (const [steamId, name] of [[FROSTBYTE, 'Frost Byte'], [ZYR0, '✪ frost.byte'], ['76561198000000003', 'Studio'], ['76561198000000004', '雪']] as const) {
      const browser = server.browser()
      await browser.signIn(steamId, name)
      handles.push((await browser.get<{ player: { id: string } }>('/api/session')).player.id)
    }
    expect(handles).toEqual(['frost-byte', 'frost-byte-2', 'studio-2', 'player'])
  })

  it('gives a player Steam did not name a better address once it does', async () => {
    const server = startServer()
    const browser = server.browser()
    await browser.send('GET', await browser.steamAnswer(FROSTBYTE))
    expect(await browser.get('/api/session')).toMatchObject({ player: { id: 'player', name: 'Player' } })
    await browser.signIn(FROSTBYTE, 'frostbyte')
    expect(await browser.get('/api/session')).toMatchObject({ player: { id: 'frostbyte', name: 'frostbyte' } })
  })
})

describe('the site’s own pages', () => {
  it('are the only ones that can change something', async () => {
    const browser = startServer().browser()
    await browser.signIn(FROSTBYTE, 'frostbyte')
    const refused = await browser.send('DELETE', '/api/session', undefined, { origin: 'https://evil.test' })
    expect(refused.status).toBe(403)
    expect(await refused.json()).toEqual({ error: { code: 'wrong-origin' } })
    expect(await browser.get('/api/session')).not.toBeNull()
  })

  it('ask visitors to sign in for what is theirs', async () => {
    const browser = startServer().browser()
    for (const address of ['/api/library', '/api/demos', '/api/stats/overview/cs2', '/api/settings/page', '/api/events']) {
      const response = await browser.send('GET', address)
      expect(response.status, address).toBe(401)
      expect(await response.json()).toEqual({ error: { code: 'sign-in' } })
    }
  })

  it('answer an address they do not have with JSON', async () => {
    const response = await startServer().browser().send('GET', '/api/nothing-here')
    expect(response.status).toBe(404)
    expect(await response.json()).toEqual({ error: { code: 'not-found' } })
  })
})
