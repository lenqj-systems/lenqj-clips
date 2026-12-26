import { afterEach, describe, expect, it } from 'vitest'
import type { MontageStatus } from '../../../domain/studio'
import { createSampleAdapter, type SampleAdapter } from '../sampleAdapter'

let adapter: SampleAdapter | undefined
const open = (options: Parameters<typeof createSampleAdapter>[0] = {}) => {
  adapter = createSampleAdapter({ paused: true, storage: null, signedIn: true, ...options })
  return adapter
}
afterEach(() => adapter?.dispose())

/** Resolves once `check` holds after something changed in Studio. */
function whenStudio({ subscribe }: SampleAdapter, check: () => Promise<boolean>): Promise<void> {
  return new Promise((resolve) => {
    const stop = subscribe('studio', () => {
      void check().then((there) => {
        if (!there) return
        stop()
        resolve()
      })
    })
  })
}

describe('the sample’s own montages', () => {
  it('go from the line to being made, then out', async () => {
    const site = open({ paused: false, tickMs: 20 })
    const [a, b] = Object.keys((await site.getLibrary()).plays)
    if (!a || !b) throw new Error('Two plays needed.')
    const before = await site.studio.getMontages()
    const seen: MontageStatus['kind'][] = []
    const statusOf = async (id: string) => (await site.studio.getMontages()).find((montage) => montage.id === id)?.status.kind

    const { id, title, playIds, status } = await site.studio.makeMontage([b, a], 'Two of them')
    expect({ title, playIds, status }).toEqual({ title: 'Two of them', playIds: [b, a], status: { kind: 'waiting', ahead: 0 } })
    expect((await site.studio.getMontages()).map((montage) => montage.id)).toEqual([id, ...before.map((montage) => montage.id)])
    await whenStudio(site, async () => {
      const kind = await statusOf(id)
      if (kind && !seen.includes(kind)) seen.push(kind)
      return kind === 'ready'
    })
    expect(seen).toEqual(['making', 'ready'])
  })

  it('are named by their plays when the player gives them no name', async () => {
    const { studio, getLibrary } = open()
    const { plays } = await getLibrary()
    const [ace, other] = [Object.values(plays).find((play) => play.tag === 'Ace'), Object.values(plays).find((play) => play.tag === '3K')]
    if (!ace || !other) throw new Error('An ace and a 3K needed.')
    expect((await studio.makeMontage([other.id, ace.id])).title).toBe('Ace and 3K montage')
  })

  it('leave the community and the player’s page when they are deleted', async () => {
    const { studio, sharing, social, getSession } = open()
    const [montage] = await studio.getMontages()
    const session = await getSession()
    if (!montage || !session) throw new Error('A montage and its player needed.')
    const onPage = async () => (await social.getProfile(session.player.name))?.montages.some((clip) => clip.id === montage.id)

    await sharing.publish({ kind: 'montage', id: montage.id })
    expect((await studio.getMontages())[0]?.status).toEqual({ kind: 'ready', posted: true })
    expect(await onPage()).toBe(true)
    expect(await sharing.getPublicVideo(montage.id)).toBeDefined()

    await studio.removeMontage(montage.id)
    expect((await studio.getMontages()).some((other) => other.id === montage.id)).toBe(false)
    expect(await onPage()).toBe(false)
    expect(await sharing.getPublicVideo(montage.id)).toBeUndefined()
  })
})
