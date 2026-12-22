import { describe, expect, it, vi } from 'vitest'
import { GONE, No, PretendServer } from '../../test/pretendServer'
import { isRefused, Refused } from '../refused'
import { Client } from './client'

const reasonOf = (asking: Promise<unknown>) =>
  asking.then(
    () => 'answered',
    (error: unknown) => (isRefused(error) ? error.reason : error),
  )

describe('asking the server', () => {
  it('sends JSON and answers with JSON, or with nothing when there is nothing to say', async () => {
    const server = new PretendServer({ 'POST /api/things': { id: 'a' }, 'PUT /api/things/a': undefined })
    const client = new Client(() => {})
    expect(await client.ask('/api/things?x=1', { method: 'POST', body: { name: 'one' } })).toEqual({ id: 'a' })
    expect(await client.ask('/api/things/a', { method: 'PUT' })).toBeUndefined()
    expect(server.asked[0]).toMatchObject({ route: 'POST /api/things', body: { name: 'one' } })
    expect(server.asked[0]?.query.get('x')).toBe('1')
  })

  it('asks once for what several screens want at the same moment, and anew a moment later', async () => {
    const server = new PretendServer({ 'GET /api/library': { plays: {} } })
    const client = new Client(() => {})
    const [one, two] = await Promise.all([client.get('/api/library'), client.get('/api/library')])
    expect(one).toBe(two)
    expect(server.times('GET /api/library')).toBe(1)
    await client.get('/api/library')
    expect(server.times('GET /api/library')).toBe(2)
  })

  it('answers null as null: nobody is signed in', async () => {
    new PretendServer({ 'GET /api/session': null })
    expect(await new Client(() => {}).get('/api/session')).toBeNull()
  })

  it('gives a refusal with its reason and details', async () => {
    new PretendServer({ 'POST /api/demos': new No(413, 'demo-too-big', { maxBytes: 100 }) })
    const error: unknown = await new Client(() => {}).ask('/api/demos', { method: 'POST' }).catch((it: unknown) => it)
    expect(error).toBeInstanceOf(Refused)
    expect(error).toMatchObject({ reason: 'demo-too-big', details: { maxBytes: 100 } })
  })

  it('has undefined for what does not exist, and still fails for anything else', async () => {
    const server = new PretendServer()
    const client = new Client(() => {})
    expect(await client.find('/api/clips/nope')).toBeUndefined()
    server.on('GET /api/showcase', null)
    expect(await client.find('/api/showcase')).toBeUndefined()
    server.on('GET /api/clips/nope', new No(500, 'broken'))
    expect(await reasonOf(client.find('/api/clips/nope'))).toBe('broken')
  })

  it('is out of reach when the line breaks, or when a proxy answers in the server’s place', async () => {
    const server = new PretendServer({ 'GET /api/library': GONE })
    const client = new Client(() => {})
    expect(await reasonOf(client.get('/api/library'))).toBe('unreachable')
    server.on('GET /api/library', () => new Response('<h1>Bad gateway</h1>', { status: 502 }))
    expect(await reasonOf(client.get('/api/library'))).toBe('unreachable')
    server.on('GET /api/library', () => new Response('<h1>Welcome to the hotel</h1>', { status: 200 }))
    expect(await reasonOf(client.get('/api/library'))).toBe('unreachable')
  })

  it('says so when the player’s session is over', async () => {
    new PretendServer({ 'GET /api/library': new No(401, 'sign-in') })
    const over = vi.fn()
    expect(await reasonOf(new Client(over).get('/api/library'))).toBe('sign-in')
    expect(over).toHaveBeenCalledTimes(1)
  })

  it('leaves a request the site gave up on as fetch does', async () => {
    new PretendServer({ 'GET /api/library': {} })
    const stop = new AbortController()
    stop.abort()
    await expect(new Client(() => {}).ask('/api/library', { signal: stop.signal })).rejects.toMatchObject({ name: 'AbortError' })
  })
})
