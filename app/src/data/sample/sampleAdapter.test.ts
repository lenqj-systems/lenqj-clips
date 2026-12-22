import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { games } from '../../config/games'
import { createSampleAdapter } from './sampleAdapter'
import { cutPlays } from './simulate'

const TICK = 10

function memoryStorage() {
  const store = new Map<string, string>()
  return {
    store,
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => void store.set(key, value),
    removeItem: (key: string) => void store.delete(key),
  }
}

describe('sample adapter', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('remembers who signed in where it is told to, and forgets on sign-out', async () => {
    const storage = memoryStorage()
    const adapter = createSampleAdapter({ storage, paused: true })
    expect(await adapter.getSession()).toBeNull()
    await expect(adapter.getLibrary()).rejects.toThrow()

    const session = await adapter.signIn('steam', '/')
    expect(session.player.name).toBe('frostbyte')
    expect(session.linked).toEqual(['steam', 'faceit'])
    expect(await createSampleAdapter({ storage, paused: true }).getSession()).not.toBeNull()

    await adapter.signOut()
    expect(storage.store.size).toBe(0)
    expect(await adapter.getSession()).toBeNull()
  })

  it('tells only the listeners of a topic, until they stop listening', async () => {
    const adapter = createSampleAdapter({ storage: null, paused: true })
    const session = vi.fn()
    const demos = vi.fn()
    const stop = adapter.subscribe('session', session)
    adapter.subscribe('demos', demos)
    await adapter.signIn('faceit', '/')
    expect(session).toHaveBeenCalledTimes(1)
    expect(demos).not.toHaveBeenCalled()
    stop()
    await adapter.signOut()
    expect(session).toHaveBeenCalledTimes(1)
  })

  it('uploads a demo, reads it round by round and cuts it into a new match', async () => {
    const adapter = createSampleAdapter({ storage: null, signedIn: true, tickMs: TICK })
    const library = vi.fn()
    adapter.subscribe('library', library)

    const demo = await adapter.uploadDemo(new File(['demo'], 'inferno_faceit_1220.dem'))
    expect(demo.status).toEqual({ kind: 'uploading', progress: 0 })

    vi.advanceTimersByTime(TICK * 17)
    const reading = (await adapter.getDemos()).find((d) => d.id === demo.id)
    expect(reading?.status).toMatchObject({ kind: 'finding', at: { round: 1 } })
    expect(reading?.match).toMatchObject({ gameId: 'cs2', mapId: 'inferno', sourceId: 'faceit' })

    vi.advanceTimersByTime(TICK * 40)
    expect((await adapter.getDemos()).some((d) => d.id === demo.id)).toBe(false)

    const { matches, plays } = await adapter.getLibrary()
    const match = matches.find((m) => m.id === `m-${demo.id}`)
    expect(match).toMatchObject({ isNew: true, mapId: 'inferno', sourceId: 'faceit' })
    expect(match?.playIds.length).toBeGreaterThanOrEqual(2)
    expect(match?.playIds.every((id) => plays[id]?.matchId === match.id)).toBe(true)
    expect(match?.playIds.filter((id) => plays[id]?.best)).toHaveLength(1)
    expect(match?.montage?.playIds).toEqual(match?.playIds)
    expect(library).toHaveBeenCalled()

    // With nothing left to read, the pretend server stops.
    expect(vi.getTimerCount()).toBe(0)
  })

  it('refuses a file that is not a demo, and lets the player remove it', async () => {
    const adapter = createSampleAdapter({ storage: null, signedIn: true, paused: true })
    const demo = await adapter.uploadDemo(new File(['text'], 'notes.txt'))
    expect(demo.status).toEqual({ kind: 'rejected', reason: 'not-a-demo' })

    await adapter.cancelDemo(demo.id)
    expect((await adapter.getDemos()).some((d) => d.id === demo.id)).toBe(true)

    await adapter.removeDemo(demo.id)
    expect((await adapter.getDemos()).some((d) => d.id === demo.id)).toBe(false)
  })

  it('cancels an upload', async () => {
    const adapter = createSampleAdapter({ storage: null, signedIn: true, paused: true })
    const demo = await adapter.uploadDemo(new File(['demo'], 'mirage.dem'))
    await adapter.cancelDemo(demo.id)
    expect((await adapter.getDemos()).some((d) => d.id === demo.id)).toBe(false)
  })

  it('holds every demo where it is when paused', async () => {
    const adapter = createSampleAdapter({ storage: null, signedIn: true, paused: true, tickMs: TICK })
    const before = await adapter.getDemos()
    vi.advanceTimersByTime(TICK * 100)
    expect(await adapter.getDemos()).toEqual(before)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('stops counting a match as new once it is seen, and says so once', async () => {
    const adapter = createSampleAdapter({ storage: null, signedIn: true, paused: true })
    const library = vi.fn()
    adapter.subscribe('library', library)
    const fresh = (await adapter.getLibrary()).matches.find((m) => m.isNew)
    if (!fresh) throw new Error('The sample library needs a new match.')

    await adapter.markSeen(fresh.id)
    await adapter.markSeen(fresh.id)
    expect(library).toHaveBeenCalledTimes(1)
    expect((await adapter.getLibrary()).matches.find((m) => m.id === fresh.id)?.isNew).toBe(false)
  })

  it('posts a montage and takes it back', async () => {
    const adapter = createSampleAdapter({ storage: null, signedIn: true, paused: true })
    const withMontage = (await adapter.getLibrary()).matches.find((m) => m.montage)
    const montage = withMontage?.montage
    if (!montage) throw new Error('The sample library needs a montage.')

    await adapter.sharing.publish({ kind: 'montage', id: montage.id })
    expect((await adapter.getLibrary()).matches.find((m) => m.montage?.id === montage.id)?.montage?.posted).toBe(true)
    await adapter.sharing.unpublish({ kind: 'montage', id: montage.id })
    expect((await adapter.getLibrary()).matches.find((m) => m.montage?.id === montage.id)?.montage?.posted).toBe(false)
  })

  it('follows a creator once, and only for someone signed in', async () => {
    const adapter = createSampleAdapter({ storage: null, paused: true })
    const creator = (await adapter.getCommunity('week')).creators[0]
    if (!creator) throw new Error('The sample feed needs a creator.')

    await expect(adapter.setFollowing(creator.id, true)).rejects.toThrow()
    await adapter.signIn('steam', '/')
    await adapter.setFollowing(creator.id, true)
    await adapter.setFollowing(creator.id, true)
    const after = (await adapter.getCommunity('week')).creators.find((c) => c.id === creator.id)
    expect(after).toMatchObject({ following: true, followers: creator.followers + 1 })
  })

  it('answers a download of sample content with no file', async () => {
    const adapter = createSampleAdapter({ storage: null, signedIn: true, paused: true })
    expect(await adapter.requestDownload({ kind: 'play', id: 'any' }, 'tall')).toEqual({ kind: 'sample' })
  })
})

describe('cutting plays', () => {
  it('cuts the same demo the same way every time', () => {
    const demo = { id: 'd-1', fileName: 'nuke.dem', sizeBytes: 1, addedAt: '2026-12-20T12:00:00Z', status: { kind: 'uploading', progress: 1 } } as const
    const header = { gameId: 'cs2', mapId: 'nuke', sourceId: 'premier', score: { us: 13, them: 9 } }
    const first = cutPlays(demo, header, games.get('cs2'))
    const second = cutPlays(demo, header, games.get('cs2'))
    expect(second).toEqual(first)
    expect(first.plays.every((play) => play.round >= 1 && play.round <= 22)).toBe(true)
  })
})
