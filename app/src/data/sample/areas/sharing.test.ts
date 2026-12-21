import { afterEach, describe, expect, it, vi } from 'vitest'
import { createSampleAdapter, type SampleAdapter, type SampleAdapterOptions } from '../sampleAdapter'

let adapter: SampleAdapter | undefined
const open = (options: SampleAdapterOptions = {}) => {
  adapter = createSampleAdapter({ paused: true, storage: null, signedIn: true, tickMs: 5, ...options })
  return adapter
}
afterEach(() => adapter?.dispose())

describe('sample sharing', () => {
  it('shows a public play with its comments and the owner’s other plays by views', async () => {
    const page = await open().sharing.getPublicVideo('p6')
    if (!page) throw new Error('p6 is public.')
    expect(page.mine).toBe(true)
    expect(page.video).toMatchObject({ kind: 'play', title: 'Ace through banana', meta: 'Inferno, round 17 · AK-47 · 5 kills', views: 48_000, rep: 6200 })
    expect(page.video.owner).toMatchObject({ id: 'frostbyte', followers: 12_000 })
    expect(page.video.comments.map((c) => `${c.author.name}: ${c.text}`)).toEqual(['kapa: clean. nothing else to say', 'sarm4: sound on for this one'])
    expect(page.more.map((card) => card.title)).toEqual(['AWP 3K from window', 'Ace on B', '1v3 before the half', 'Clutch 1v2 on A', '3K under monster'])
    expect(page.more.every((card) => card.kind === 'play')).toBe(true)
  })

  it('shows a montage, nothing for a video that is not public, and a visitor’s page that is not theirs', async () => {
    const a = open({ signedIn: false })
    expect((await a.sharing.getPublicVideo('mt-vtg'))?.video).toMatchObject({ kind: 'montage', title: 'Inferno 13–7 montage', meta: 'Montage · 7 plays · 1:41' })
    expect(await a.sharing.getPublicVideo('nothing')).toBeUndefined()
    expect(await a.sharing.getPublicVideo('p1')).toBeUndefined()
    expect((await a.sharing.getPublicVideo('p6'))?.mine).toBe(false)
    await expect(a.sharing.setRep('p6', true)).rejects.toThrow()
  })

  it('publishes a video once its link is copied, and takes no +rep from its owner', async () => {
    const a = open()
    await a.sharing.publish({ kind: 'play', id: 'p1' })
    expect((await a.sharing.getPublicVideo('p1'))?.video.views).toBe(0)
    await expect(a.sharing.publish({ kind: 'play', id: 'nobody' })).rejects.toThrow()
    await expect(a.sharing.setRep('p6', true)).rejects.toThrow()
  })

  it('starts with YouTube linked, a page of six plays and two montages, and one failed upload', async () => {
    const settings = await open().sharing.getSettings()
    expect(settings.page).toMatchObject({ showStats: true, showTrust: false, plays: 6, montages: 2, followers: 12_000 })
    expect(settings.platforms).toEqual([
      { platform: 'youtube', status: 'linked', account: 'frostbyte', auto: { best: false, montage: true } },
      { platform: 'tiktok', status: 'off', auto: { best: true, montage: false } },
      { platform: 'instagram', status: 'off', auto: { best: true, montage: false } },
    ])
    expect(settings.posts.map((post) => `${post.title} ${post.status.kind}`)).toEqual([
      'Inferno 13–7 montage live',
      'Mirage 13–11 montage live',
      'Anubis 13–9 montage failed',
    ])
  })

  it('signs in to TikTok over a step, and keeps the switches it is given', async () => {
    const a = open()
    const linking = a.sharing.linkPlatform('tiktok')
    expect((await a.sharing.getSettings()).platforms.find((p) => p.platform === 'tiktok')?.status).toBe('signing-in')
    await linking
    expect((await a.sharing.getSettings()).platforms.find((p) => p.platform === 'tiktok')).toMatchObject({ status: 'linked', account: 'frostbyte' })
    await a.sharing.setAutoPost('tiktok', 'montage', true)
    expect((await a.sharing.getSettings()).platforms.find((p) => p.platform === 'tiktok')?.auto).toEqual({ best: true, montage: true })
    await expect(a.sharing.setAutoPost('tiktok', 'everything', true)).rejects.toThrow()
    await a.sharing.unlinkPlatform('tiktok')
    expect((await a.sharing.getSettings()).platforms.find((p) => p.platform === 'tiktok')?.status).toBe('off')
  })

  it('uploads a post step by step until it is live, and holds it still while the sample does', async () => {
    const still = open()
    const failed = (await still.sharing.getSettings()).posts.find((post) => post.status.kind === 'failed')
    if (!failed) throw new Error('One upload failed.')
    await still.sharing.retryPost(failed.id)
    expect((await still.sharing.getSettings()).posts.find((post) => post.id === failed.id)?.status).toEqual({ kind: 'posting', progress: 8 })
    still.dispose()

    const moving = open({ paused: false })
    await moving.sharing.retryPost(failed.id)
    await vi.waitFor(async () => {
      expect((await moving.sharing.getSettings()).posts.find((post) => post.id === failed.id)?.status).toEqual({ kind: 'live' })
    })
  })

  it('posts a play to a linked site only, and shows where it stands', async () => {
    const a = open()
    const target = { kind: 'play', id: 'p6' } as const
    await expect(a.sharing.postTo('tiktok', target)).rejects.toThrow('TikTok is not linked.')
    await expect(a.sharing.postTo('youtube', { kind: 'play', id: 'nobody' })).rejects.toThrow()
    await a.sharing.postTo('youtube', target)
    const share = await a.sharing.getShare(target)
    expect(share.platforms.map((p) => [p.platform, p.status, p.post?.kind])).toEqual([
      ['youtube', 'linked', 'posting'],
      ['tiktok', 'off', undefined],
      ['instagram', 'off', undefined],
    ])
    expect((await a.sharing.getSettings()).posts[0]).toMatchObject({ title: 'Ace through banana', platform: 'youtube' })
    expect(await a.sharing.requestStory(target)).toEqual({ kind: 'sample' })
  })
})
