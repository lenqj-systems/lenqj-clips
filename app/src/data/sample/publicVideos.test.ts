import { afterEach, describe, expect, it } from 'vitest'
import { createSampleAdapter, type SampleAdapter } from './sampleAdapter'

// My plays, Sharing and the player's page each show what the player made public. The sample keeps
// that in one record, so the three always agree, as they will on the real server.
let adapter: SampleAdapter | undefined
const open = () => {
  adapter = createSampleAdapter({ paused: true, storage: null, signedIn: true })
  return adapter
}
afterEach(() => adapter?.dispose())

const montageOf = async (a: SampleAdapter, montageId: string) =>
  (await a.getLibrary()).matches.find((m) => m.montage?.id === montageId)?.montage

describe('what the player made public', () => {
  it('starts the same in My plays, on the public page, on the player’s page and in the page counts', async () => {
    const a = open()
    expect((await montageOf(a, 'mt-vtg'))?.posted).toBe(true)
    expect(await a.sharing.getPublicVideo('mt-vtg')).toBeDefined()
    const profile = await a.social.getProfile('frostbyte')
    expect(profile?.montages.map((c) => c.id)).toContain('mt-vtg')
    expect(profile?.plays.map((c) => c.id)).toContain('p6')
    const { page } = await a.sharing.getSettings()
    expect(page.montages).toBe(profile?.montages.length)
    expect(page.plays).toBe(profile?.plays.length)
  })

  it('takes a montage off every page when the player unposts it in My plays, and puts it back', async () => {
    const a = open()
    await a.sharing.unpublish({ kind: 'montage', id: 'mt-vtg' })
    expect((await montageOf(a, 'mt-vtg'))?.posted).toBe(false)
    expect(await a.sharing.getPublicVideo('mt-vtg')).toBeUndefined()
    expect((await a.social.getProfile('frostbyte'))?.montages.map((c) => c.id)).not.toContain('mt-vtg')

    await a.sharing.publish({ kind: 'montage', id: 'mt-vtg' })
    expect((await a.sharing.getPublicVideo('mt-vtg'))?.video.views).toBe(0)
    expect((await a.social.getProfile('frostbyte'))?.montages.map((c) => c.id)).toContain('mt-vtg')
  })

  it('marks a montage posted in My plays when its link is shared', async () => {
    const a = open()
    const library = await a.getLibrary()
    const unposted = library.matches.find((m) => m.montage && !m.montage.posted)?.montage
    if (!unposted) throw new Error('The sample needs a montage that is not posted.')
    await a.sharing.publish({ kind: 'montage', id: unposted.id })
    expect((await montageOf(a, unposted.id))?.posted).toBe(true)
    expect((await a.social.getProfile('frostbyte'))?.montages.map((c) => c.id)).toContain(unposted.id)
  })

  it('tells My plays, Sharing and Community screens when something is posted', async () => {
    const a = open()
    const heard: string[] = []
    for (const topic of ['library', 'sharing', 'social'] as const) a.subscribe(topic, () => heard.push(topic))
    await a.sharing.unpublish({ kind: 'montage', id: 'mt-vtg' })
    expect(heard.sort()).toEqual(['library', 'sharing', 'social'])
  })
})
