import { afterEach, describe, expect, it } from 'vitest'
import { providers } from '../../../config/providers'
import { CodeRejected, codeProblem, codeProblems, type CodesConnection } from '../../../domain/connections'
import type { Topic } from '../../adapter'
import { createSampleAdapter, sampleOptionsFrom, type SampleAdapter } from '../sampleAdapter'
import { SAMPLE_CODES, SAMPLE_EXPIRED_CODES } from './connectionsSeed'

const steamCodes = () => {
  const connect = providers.get('steam').connect
  if (connect?.method !== 'codes') throw new Error('Steam links with codes.')
  return connect.codes
}

let adapter: SampleAdapter | undefined
/** The sample set up as the page at `address` would set it up (?connect=). */
const open = (address = '/') => {
  const { search } = new URL(address, 'https://site.invalid')
  adapter = createSampleAdapter({ ...sampleOptionsFrom(search), paused: true, storage: null, signedIn: true, tickMs: 5 })
  return adapter
}
afterEach(() => adapter?.dispose())

const steamOf = async (a: SampleAdapter): Promise<CodesConnection> => {
  const steam = (await a.connections.getConnections()).find((c) => c.provider === 'steam')
  if (steam?.method !== 'codes') throw new Error('No Steam connection.')
  return steam
}

describe('codes', () => {
  it('names a missing code, a code of the wrong shape and one that stopped working', () => {
    const [history, match] = steamCodes()
    if (!history || !match) throw new Error('Steam asks for two codes.')
    const expired = SAMPLE_EXPIRED_CODES.steam
    expect(codeProblem(history, '  ')).toBe('Paste your match history code.')
    expect(codeProblem(history, 'nope')).toBe('That doesn’t look like a match history code.')
    expect(codeProblem(history, 'aj7k-qm4zt-9wxb')).toBeUndefined()
    expect(codeProblem(match, 'XXXX-Rt4Wq-8nZp2-K7mXc-Lb3Vd-9hJsF')).toBe('Match codes start with CSGO-.')
    expect(codeProblem(match, expired?.value ?? '', expired?.value)).toBe('This code stopped working. Paste the code of your newest match.')
    expect(codeProblems(steamCodes(), { ...SAMPLE_CODES.steam })).toEqual({})
    expect(Object.keys(codeProblems(steamCodes(), {}))).toEqual(['history', 'match'])
  })
})

describe('sample connections', () => {
  it('starts with Steam and FACEIT linked, the newest Steam match beside them', async () => {
    const a = open()
    const steam = await steamOf(a)
    expect(steam).toMatchObject({ status: 'linked', messages: true, latestMatchId: 'mrg', codes: SAMPLE_CODES.steam })
    expect((await a.connections.getConnections()).find((c) => c.provider === 'faceit')).toMatchObject({ method: 'extension', status: 'linked' })
    expect((await a.getSession())?.linked).toEqual(['steam', 'faceit'])
  })

  it('can start with nothing linked, or with a Steam code that stopped working', async () => {
    let a = open('/connect?connect=off')
    expect(await steamOf(a)).toMatchObject({ status: 'off', codes: {} })
    expect((await a.getSession())?.linked).toEqual([])
    a.dispose()

    a = open('/connect?connect=needs-code')
    const steam = await steamOf(a)
    expect(steam.status).toBe('needs-code')
    expect(steam.stale).toEqual(SAMPLE_EXPIRED_CODES.steam)
    expect(steam.codes.match).toBe(SAMPLE_EXPIRED_CODES.steam?.value)
    expect((await a.getSession())?.linked).toEqual([])
  })

  it('turns the expired code down after a step, and links Steam with good codes', async () => {
    const a = open('/connect?connect=needs-code')
    const heard: Topic[] = []
    a.subscribe('connections', () => heard.push('connections'))
    a.subscribe('session', () => heard.push('session'))

    const refused = a.connections.linkCodes('steam', { history: 'AJ7K-QM4ZT-9WXB', match: SAMPLE_EXPIRED_CODES.steam?.value ?? '' })
    await expect(refused).rejects.toBeInstanceOf(CodeRejected)
    await expect(refused).rejects.toMatchObject({ field: 'match' })
    expect(heard).toEqual([])

    await a.connections.linkCodes('steam', { history: 'AJ7K-QM4ZT-9WXB', match: 'CSGO-Rt4Wq-8nZp2-K7mXc-Lb3Vd-9hJsF' })
    expect(await steamOf(a)).toMatchObject({ status: 'linked', latestMatchId: 'mrg' })
    expect((await steamOf(a)).stale).toBeUndefined()
    expect(heard).toEqual(['connections', 'session'])
    expect((await a.getSession())?.linked).toContain('steam')
  })

  it('unlinks Steam, turns its messages off and removes the FACEIT extension', async () => {
    const a = open()
    await a.connections.setMessages('steam', false)
    expect((await steamOf(a)).messages).toBe(false)
    await a.connections.unlink('steam')
    expect(await steamOf(a)).toMatchObject({ status: 'off', codes: {} })
    await a.connections.setExtension('faceit', false)
    expect((await a.connections.getConnections()).find((c) => c.provider === 'faceit')?.status).toBe('off')
    expect((await a.getSession())?.linked).toEqual([])
    await expect(a.connections.setExtension('steam', true)).rejects.toThrow()
  })
})
