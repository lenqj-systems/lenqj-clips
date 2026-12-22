import { describe, expect, it } from 'vitest'
import type { ClipThread, CommunityFeed, CreatorPage, PublicProfile, PublicVideoPage, SearchResults, Showcase, WeekTop } from '../src/contract.ts'
import { DAY } from '../src/lib/clock.ts'
import { FROSTBYTE, playerWithMatch, startServer, ZYR0, type Browser } from './server.ts'

const SPECTATOR = '76561198000000099'

async function stage() {
  const server = startServer()
  const owner = await playerWithMatch(server)
  const [threeKill = '', ace = ''] = owner.match.playIds
  const viewer = server.browser()
  await viewer.signIn(SPECTATOR, 'viewer')
  const post = (id: string, on = true, by: Browser = owner.browser) => by.send('PUT', `/api/videos/${id}/post`, { on })
  return { server, owner: owner.browser, match: owner.match, threeKill, ace, montage: owner.match.montage.id, viewer, visitor: server.browser(), post }
}

describe('posting', () => {
  it('is the player’s choice: nothing shows before, everything goes when they take it back', async () => {
    const { owner, visitor, ace, post } = await stage()
    const everywhere = async () => {
      const feed = await visitor.get<CommunityFeed>('/api/community?period=week')
      const profile = await visitor.get<PublicProfile>('/api/profiles/frostbyte')
      const creator = await visitor.get<CreatorPage>('/api/creators/frostbyte')
      const search = await visitor.get<SearchResults>('/api/search?q=ace')
      const top = await visitor.get<WeekTop>('/api/top')
      return [feed.trending, feed.fresh, profile.plays, creator.clips, search.clips, top.clips].map((list) => list.length)
    }
    const page = async () => [(await visitor.send('GET', `/api/clips/${ace}`)).status, (await visitor.send('GET', `/api/videos/${ace}`)).status]
    const posted = () => owner.get(`/api/videos/${ace}/post`)

    expect(await everywhere()).toEqual([0, 0, 0, 0, 0, 0])
    expect(await page()).toEqual([404, 404])
    expect(await posted()).toEqual({ on: false })
    expect((await post(ace)).status).toBe(204)
    expect(await everywhere()).toEqual([1, 1, 1, 1, 1, 1])
    expect(await page()).toEqual([200, 200])
    expect(await posted()).toEqual({ on: true })
    await post(ace, false)
    expect(await everywhere()).toEqual([0, 0, 0, 0, 0, 0])
    expect(await page()).toEqual([404, 404])
    expect((await owner.send('GET', '/api/community')).status).toBe(200)
  })

  it('is not for other people’s videos', async () => {
    const { ace, viewer, visitor, post } = await stage()
    expect((await post(ace, true, viewer)).status).toBe(404)
    expect((await post(ace, true, visitor)).status).toBe(401)
    expect((await viewer.send('GET', `/api/videos/${ace}/post`)).status).toBe(404)
    expect((await visitor.send('GET', `/api/videos/${ace}/post`)).status).toBe(401)
  })
})

describe('+rep and comments', () => {
  it('count once per player, and never the player’s own', async () => {
    const { owner, viewer, ace, post } = await stage()
    await post(ace)
    const rep = (by: Browser, on: boolean) => by.send('PUT', `/api/videos/${ace}/rep`, { on })
    await rep(viewer, true)
    await rep(viewer, true)
    expect(await viewer.get<ClipThread>(`/api/clips/${ace}`)).toMatchObject({ repGiven: true, clip: { rep: 1 } })
    expect(await owner.get<ClipThread>(`/api/clips/${ace}`)).toMatchObject({ repGiven: false, clip: { rep: 1 } })
    const own = await rep(owner, true)
    expect([own.status, await own.json()]).toEqual([403, { error: { code: 'own-video' } }])
    await rep(viewer, false)
    await rep(viewer, false)
    expect(await viewer.get<ClipThread>(`/api/clips/${ace}`)).toMatchObject({ repGiven: false, clip: { rep: 0 } })
  })

  it('make one thread under a video, wherever it is opened', async () => {
    const { server, owner, viewer, visitor, ace, post } = await stage()
    await post(ace)
    const say = (by: Browser, text: string) => by.send('POST', `/api/videos/${ace}/comments`, { text })
    expect(await (await say(viewer, '  clean \n\n spray\u202e ')).json()).toMatchObject({ text: 'clean spray', author: { id: 'viewer', name: 'viewer' } })
    server.pass(1000)
    await say(owner, 'ty')
    const thread = await visitor.get<ClipThread>(`/api/clips/${ace}`)
    const page = await visitor.get<PublicVideoPage>(`/api/videos/${ace}`)
    expect(thread.comments.map((comment) => comment.text)).toEqual(['ty', 'clean spray'])
    expect(page.video.comments.map((comment) => comment.id)).toEqual(thread.comments.map((comment) => comment.id))
    expect((await say(viewer, '   ')).status).toBe(400)
    expect((await say(viewer, 'x'.repeat(501))).status).toBe(400)
    expect((await say(visitor, 'hi')).status).toBe(401)
  })

  it('reach the open pages of everyone in the conversation', async () => {
    const { server, owner, viewer, ace, post } = await stage()
    await post(ace)
    const passerBy = server.browser()
    await passerBy.signIn(ZYR0, 'zyr0')
    const heard: string[] = []
    for (const steamId of [FROSTBYTE, SPECTATOR, ZYR0]) {
      const player = server.services.players.bySteamId(steamId)
      server.services.hub.listen(player?.id ?? '', (topics) => heard.push(`${player?.name}: ${topics.join()}`))
    }
    const say = (by: Browser) => by.send('POST', `/api/videos/${ace}/comments`, { text: 'clean' })
    await say(viewer)
    expect(heard.splice(0)).toEqual(['frostbyte: social,sharing'])
    await say(owner)
    expect(heard.splice(0)).toEqual(['viewer: social,sharing'])
  })

  it('cannot come in a flood', async () => {
    const { viewer, ace, post } = await stage()
    await post(ace)
    const answers = []
    for (let n = 0; n < 11; n += 1) answers.push((await viewer.send('POST', `/api/videos/${ace}/comments`, { text: `nice ${n}` })).status)
    expect(answers).toEqual([...Array<number>(10).fill(201), 429])
  })
})

describe('views', () => {
  it('count each viewer once a day, and not the player', async () => {
    const { server, owner, viewer, visitor, ace, post } = await stage()
    await post(ace)
    const watch = (by: Browser) => by.send('POST', `/api/videos/${ace}/view`)
    for (const by of [owner, viewer, viewer, visitor, visitor]) expect((await watch(by)).status).toBe(204)
    const views = async () => (await visitor.get<ClipThread>(`/api/clips/${ace}`)).clip.views
    expect(await views()).toBe(2)
    server.pass(DAY)
    await server.services.sweep()
    await watch(viewer)
    expect(await views()).toBe(3)
  })
})

describe('the feed', () => {
  it('puts what people watch now first', async () => {
    const { server, viewer, visitor, threeKill, ace, montage, post } = await stage()
    await post(ace)
    await post(threeKill)
    await post(montage)
    await viewer.send('PUT', `/api/videos/${threeKill}/rep`, { on: true })
    const feed = await visitor.get<CommunityFeed>('/api/community?period=day')
    expect(feed.trending.map((clip) => clip.id)).toEqual([threeKill, ace])
    expect(feed.fragmovies).toMatchObject([{ id: montage, title: 'Inferno 13–7 montage', durationSec: 101 }])
    expect(feed.fresh.map((clip) => clip.id).sort()).toEqual([threeKill, ace].sort())
    expect(feed.creators).toMatchObject([{ id: 'frostbyte', followers: 0, following: false }])

    server.pass(3 * DAY)
    expect((await visitor.get<CommunityFeed>('/api/community?period=day')).trending).toEqual([])
    expect((await visitor.get<CommunityFeed>('/api/community?period=week')).trending).toHaveLength(2)
  })

  it('shows a real demo as the promise, once a player posted enough of it', async () => {
    const { visitor, threeKill, ace, montage, post } = await stage()
    await post(montage)
    await post(ace)
    expect(await visitor.get('/api/showcase')).toBeNull()
    await post(threeKill)
    const showcase = await visitor.get<Showcase>('/api/showcase')
    expect(showcase).toMatchObject({ player: { id: 'frostbyte' }, match: { mapId: 'inferno', montage: { id: montage } }, plays: [{ id: threeKill }, { id: ace }] })
    expect(showcase.match).not.toHaveProperty('stats')
  })

  it('keeps the week’s top, and last week’s winners', async () => {
    const { server, viewer, visitor, threeKill, ace, post } = await stage()
    await post(ace)
    await post(threeKill)
    await viewer.send('PUT', `/api/videos/${ace}/rep`, { on: true })
    const now = await visitor.get<WeekTop>('/api/top')
    expect(now.clips.map(({ clip, kinds }) => [clip.id, kinds])).toEqual([
      [ace, ['ace']],
      [threeKill, ['3k']],
    ])
    expect(now.lastWeek).toEqual([])
    server.pass(7 * DAY)
    const later = await visitor.get<WeekTop>('/api/top')
    expect(later.clips).toEqual([])
    // A play without a single +rep has won nothing.
    expect(later.lastWeek).toMatchObject([{ playKind: 'ace', clip: { id: ace } }])
  })
})

describe('people', () => {
  it('can be followed, by address or from a clip', async () => {
    const { viewer, visitor, ace, post } = await stage()
    await post(ace)
    const follow = (by: Browser, handle: string, on: boolean) => by.send('PUT', `/api/creators/${handle}/follow`, { on })
    await follow(viewer, 'frostbyte', true)
    await follow(viewer, 'frostbyte', true)
    await follow(viewer, 'viewer', true)
    expect(await viewer.get<CreatorPage>('/api/creators/frostbyte')).toMatchObject({ creator: { followers: 1, following: true } })
    expect(await visitor.get<CreatorPage>('/api/creators/Frostbyte')).toMatchObject({ creator: { followers: 1, following: false } })
    expect(await viewer.get<CreatorPage>('/api/creators/viewer')).toMatchObject({ creator: { followers: 0 } })
    await follow(viewer, 'frostbyte', false)
    expect(await viewer.get<CreatorPage>('/api/creators/frostbyte')).toMatchObject({ creator: { followers: 0, following: false } })
    expect((await follow(viewer, 'nobody', true)).status).toBe(404)
  })

  it('show their numbers only if they want to', async () => {
    const { owner, visitor } = await stage()
    const seen = async (by: Browser) => (await by.get<PublicProfile>('/api/profiles/frostbyte')).stats
    expect(await seen(visitor)).toBeUndefined()
    expect(await seen(owner)).toEqual({ matches: 1, rating: 1.23, kd: 2, adr: 89, headshotPercent: 50, winPercent: 100 })
    await owner.send('PUT', '/api/settings/page', { showStats: true })
    expect(await owner.get('/api/settings/page')).toEqual({ showStats: true, showTrust: false, followers: 0, plays: 0, montages: 0 })
    expect(await seen(visitor)).toMatchObject({ matches: 1 })
  })

  it('are found by name, map or title', async () => {
    const { visitor, ace, post } = await stage()
    await post(ace)
    const found = async (query: string) => {
      const { people, clips } = await visitor.get<SearchResults>(`/api/search?${new URLSearchParams({ q: query })}`)
      return [people.length, clips.length]
    }
    expect(await found('frost')).toEqual([1, 1])
    expect(await found('Inferno')).toEqual([0, 1])
    expect(await found('AK-47')).toEqual([0, 1])
    expect(await found('nuke')).toEqual([0, 0])
    // Marks that mean something to the database mean nothing here.
    expect(await found('%')).toEqual([0, 0])
    expect(await found('')).toEqual([0, 0])
  })

  it('see one line about a video on its page', async () => {
    const { visitor, viewer, ace, threeKill, montage, post } = await stage()
    await post(ace)
    await post(threeKill)
    await post(montage)
    const page = await visitor.get<PublicVideoPage>(`/api/videos/${ace}`)
    expect(page).toMatchObject({ video: { facts: ['Inferno, round 12', '5 kills'], owner: { id: 'frostbyte' } }, more: [{ id: threeKill, kind: 'play' }] })
    expect(await viewer.get<PublicVideoPage>(`/api/videos/${montage}`)).toMatchObject({ video: { kind: 'montage', facts: ['Montage', '2 plays'] } })
  })
})

describe('the line about a video', () => {
  it('names the weapon only when the play is not already named by it', async () => {
    const KILL = { weapon: 'AK-47', weaponType: 'rifle', headshot: false, wallbang: false, noScope: false, throughSmoke: false }
    const smoke = { ...KILL, throughSmoke: true }
    const { browser, match } = await playerWithMatch(startServer(), FROSTBYTE, 'frostbyte', {
      plays: [
        { key: 'r04_3k', round: 4, labels: ['3k'], durationSec: 10, kills: [smoke, smoke, smoke] },
        { key: 'r09_3k', round: 9, labels: ['3k'], durationSec: 12, kills: [KILL, KILL, KILL] },
      ],
    })
    const said = await Promise.all(
      match.playIds.map(async (id) => {
        await browser.send('PUT', `/api/videos/${id}/post`, { on: true })
        const { video } = await browser.get<PublicVideoPage>(`/api/videos/${id}`)
        return [video.title, video.facts]
      }),
    )
    expect(said).toEqual([
      ['3K through smoke', ['Inferno, round 4', 'AK-47', '3 kills']],
      ['3K with the AK-47', ['Inferno, round 9', '3 kills']],
    ])
  })
})

describe('two players', () => {
  it('keep their own libraries', async () => {
    const server = startServer()
    const one = await playerWithMatch(server, FROSTBYTE, 'frostbyte')
    const two = await playerWithMatch(server, ZYR0, 'zyr0')
    expect(one.match.id).not.toBe(two.match.id)
    expect((await two.browser.send('PUT', `/api/videos/${one.match.playIds[0]}/post`, { on: true })).status).toBe(404)
  })
})
