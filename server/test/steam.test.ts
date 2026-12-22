import { describe, expect, it, vi } from 'vitest'
import { Steam, type Fetch } from '../src/auth/steam.ts'

const NOW = new Date('2026-12-22T12:00:00Z')
const RETURN = 'https://lenqj.test/auth/steam/return?state=abc&next=%2Fplays'
const ID = '76561198000000001'
const OPENID = 'https://steamcommunity.com/openid/login'

function answer(change: Record<string, string> = {}): URLSearchParams {
  return new URLSearchParams({
    state: 'abc',
    next: '/plays',
    'openid.ns': 'http://specs.openid.net/auth/2.0',
    'openid.mode': 'id_res',
    'openid.op_endpoint': OPENID,
    'openid.claimed_id': `https://steamcommunity.com/openid/id/${ID}`,
    'openid.identity': `https://steamcommunity.com/openid/id/${ID}`,
    'openid.return_to': RETURN,
    'openid.response_nonce': '2026-12-22T11:59:58ZxyzABC',
    'openid.assoc_handle': '1234567890',
    'openid.signed': 'signed,op_endpoint,claimed_id,identity,return_to,response_nonce,assoc_handle',
    'openid.sig': 'c2ln',
    ...change,
  })
}

function steamSaying(text: string, status = 200) {
  const fetch = vi.fn<Fetch>(() => Promise.resolve(new Response(text, { status })))
  return { fetch, steam: new Steam({ realm: 'https://lenqj.test', apiKey: undefined, fetch }) }
}

const VALID = 'ns:http://specs.openid.net/auth/2.0\nis_valid:true\n'

describe('Steam sign-in', () => {
  it('starts on Steam’s own page, and asks to come back to us', () => {
    const url = new URL(steamSaying(VALID).steam.startUrl(RETURN))
    expect(url.origin + url.pathname).toBe(OPENID)
    expect(url.searchParams.get('openid.return_to')).toBe(RETURN)
    expect(url.searchParams.get('openid.realm')).toBe('https://lenqj.test')
    expect(url.searchParams.get('openid.mode')).toBe('checkid_setup')
  })

  it('asks Steam whether an answer is really its own', async () => {
    const { steam, fetch } = steamSaying(VALID)
    expect(await steam.verify(answer(), RETURN, NOW)).toEqual({ steamId: ID, nonce: '2026-12-22T11:59:58ZxyzABC' })
    const [url, init] = fetch.mock.calls[0] ?? []
    expect(url).toBe(OPENID)
    const sent = new URLSearchParams(String(init?.body))
    expect(sent.get('openid.mode')).toBe('check_authentication')
    expect(sent.get('openid.sig')).toBe('c2ln')
    expect(sent.has('state')).toBe(false)
  })

  it('believes only Steam', async () => {
    expect(await steamSaying('ns:http://specs.openid.net/auth/2.0\nis_valid:false\n').steam.verify(answer(), RETURN, NOW)).toBeUndefined()
    expect(await steamSaying(VALID, 500).steam.verify(answer(), RETURN, NOW)).toBeUndefined()
  })

  it.each([
    ['another site’s account', { 'openid.claimed_id': `https://evil.test/openid/id/${ID}`, 'openid.identity': `https://evil.test/openid/id/${ID}` }],
    ['an address that only looks like Steam’s', { 'openid.claimed_id': `https://steamcommunity.com/openid/id/${ID}/../x`, 'openid.identity': `https://steamcommunity.com/openid/id/${ID}/../x` }],
    ['a different account in each place', { 'openid.identity': 'https://steamcommunity.com/openid/id/76561198000000002' }],
    ['an answer made for another site', { 'openid.return_to': 'https://evil.test/auth/steam/return' }],
    ['an answer from someone else’s server', { 'openid.op_endpoint': 'https://evil.test/openid/login' }],
    ['an account the signature does not cover', { 'openid.signed': 'signed,op_endpoint,return_to,response_nonce,assoc_handle' }],
    ['an old answer', { 'openid.response_nonce': '2026-12-22T09:00:00Zxyz' }],
    ['a sign-in the player turned down', { 'openid.mode': 'cancel' }],
  ])('refuses %s without asking', async (_, change) => {
    const { steam, fetch } = steamSaying(VALID)
    expect(await steam.verify(answer(change), RETURN, NOW)).toBeUndefined()
    expect(fetch).not.toHaveBeenCalled()
  })

  it('refuses an answer that says something twice', async () => {
    const twice = answer()
    twice.append('openid.claimed_id', 'https://steamcommunity.com/openid/id/76561198000000002')
    expect(await steamSaying(VALID).steam.verify(twice, RETURN, NOW)).toBeUndefined()
  })
})

describe('a player’s name and picture', () => {
  const AVATAR = 'https://avatars.steamstatic.com/abc_full.jpg'

  it('come from the public profile page without a key', async () => {
    const { steam, fetch } = steamSaying(`<?xml version="1.0"?><profile><steamID64>${ID}</steamID64><steamID><![CDATA[frost <b>byte]]></steamID><avatarFull><![CDATA[${AVATAR}]]></avatarFull></profile>`)
    expect(await steam.profile(ID)).toEqual({ name: 'frost <b>byte', avatar: AVATAR })
    expect(fetch.mock.calls[0]?.[0]).toBe(`https://steamcommunity.com/profiles/${ID}/?xml=1`)
  })

  it('come from the Web API with one', async () => {
    const reply = JSON.stringify({ response: { players: [{ steamid: ID, personaname: 'frostbyte', avatarfull: AVATAR }] } })
    const steam = new Steam({ realm: 'https://lenqj.test', apiKey: 'key', fetch: () => Promise.resolve(new Response(reply)) })
    expect(await steam.profile(ID)).toEqual({ name: 'frostbyte', avatar: AVATAR })
  })

  it('never bring a picture from anywhere but Steam', async () => {
    const { steam } = steamSaying('<steamID><![CDATA[x]]></steamID><avatarFull><![CDATA[https://evil.test/a.jpg]]></avatarFull>')
    expect(await steam.profile(ID)).toEqual({ name: 'x', avatar: undefined })
  })

  it('are left for later when Steam does not answer', async () => {
    const steam = new Steam({ realm: 'https://lenqj.test', apiKey: undefined, fetch: () => Promise.reject(new Error('no connection')) })
    expect(await steam.profile(ID)).toBeUndefined()
  })
})
