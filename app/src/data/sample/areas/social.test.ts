import { describe, expect, it, vi } from 'vitest'
import { createSampleAdapter } from '../sampleAdapter'

const sample = (signedIn: boolean) => createSampleAdapter({ paused: true, storage: null, signedIn })

describe('the sample community', () => {
  it('ranks the week by +rep and counts the player’s posted play among it', async () => {
    const week = await sample(false).social.getWeek()
    expect(week.clips).toHaveLength(14)
    expect(week.clips.map(({ clip }) => clip.id).slice(0, 3)).toEqual(['t1', 't2', 't3'])
    const reps = week.clips.map(({ clip }) => clip.rep)
    expect(reps).toEqual([...reps].sort((a, b) => b - a))
    const mine = week.clips.findIndex(({ clip }) => clip.creator.id === 'frostbyte')
    expect(mine).toBe(11)
    expect(week.lastWeek.map((win) => win.playKind)).toEqual(['ace', '4k', 'clutch', 'awp', 'pistol', 'knife'])
  })

  it('gives and takes back +rep, never on the player’s own clip, and asks a visitor to sign in', async () => {
    const adapter = sample(true)
    const heard = vi.fn()
    adapter.subscribe('social', heard)
    const before = await adapter.social.getClip('t1')
    await adapter.social.setRep('t1', true)
    const given = await adapter.social.getClip('t1')
    expect(given?.repGiven).toBe(true)
    expect(given?.clip.rep).toBe((before?.clip.rep ?? 0) + 1)
    expect(heard).toHaveBeenCalled()

    await adapter.social.setRep('t1', false)
    expect((await adapter.social.getClip('t1'))?.clip.rep).toBe(before?.clip.rep)

    await expect(adapter.social.setRep('p6', true)).rejects.toThrow()
    await expect(sample(false).social.setRep('t1', true)).rejects.toThrow()
    await expect(adapter.social.setRep('nope', true)).rejects.toThrow()
  })

  it('posts a comment at the top, and refuses empty, long or signed-out ones', async () => {
    const adapter = sample(true)
    const before = await adapter.social.getClip('t1')
    expect(before?.comments).toHaveLength(8)
    const comment = await adapter.social.addComment('t1', '  clean  ')
    expect(comment.text).toBe('clean')
    expect(comment.author.name).toBe('frostbyte')
    const after = await adapter.social.getClip('t1')
    expect(after?.comments[0]?.id).toBe(comment.id)
    expect(after?.comments).toHaveLength(9)

    await expect(adapter.social.addComment('t1', '   ')).rejects.toThrow()
    await expect(adapter.social.addComment('t1', 'x'.repeat(501))).rejects.toThrow()
    await expect(sample(false).social.addComment('t1', 'hi')).rejects.toThrow()
  })

  it('shows one thread under a video, on its clip page and behind its link', async () => {
    const adapter = sample(true)
    await adapter.social.addComment('p6', 'clean')
    const clip = await adapter.social.getClip('p6')
    const shared = await adapter.sharing.getPublicVideo('p6')
    expect(clip?.comments.map((comment) => comment.text)).toEqual(['clean', 'clean. nothing else to say', 'sound on for this one'])
    expect(shared?.video.comments).toEqual(clip?.comments)
  })

  it('answers undefined for a clip, creator or handle that does not exist', async () => {
    const adapter = sample(false)
    expect(await adapter.social.getClip('nope')).toBeUndefined()
    expect(await adapter.social.getCreator('nope')).toBeUndefined()
    expect(await adapter.social.getProfile('nope')).toBeUndefined()
  })

  it('enters one of the player’s fitting plays, then swaps it', async () => {
    const adapter = sample(true)
    const open = await adapter.social.getChallenge()
    expect(open.entries).toBe(214)
    expect(open.entered).toBeUndefined()
    expect(open.fits.map((play) => play.id)).toEqual(['p2', 'm2', 'a2'])

    await adapter.social.enterChallenge(open.id, 'm2')
    const entered = await adapter.social.getChallenge()
    expect(entered.entered).toEqual({ playId: 'm2' })
    expect(entered.entries).toBe(215)
    expect(entered.top[0]?.id).toBe('m2')

    await adapter.social.enterChallenge(open.id, 'p2')
    const swapped = await adapter.social.getChallenge()
    expect(swapped.entered).toEqual({ playId: 'p2' })
    expect(swapped.top.filter((clip) => clip.creator.id === 'frostbyte')).toHaveLength(1)
    // Entering posts the play, so it joins this week's top.
    expect((await adapter.social.getWeek()).clips.some(({ clip }) => clip.id === 'p2')).toBe(true)

    await expect(adapter.social.enterChallenge(open.id, 'p6')).rejects.toThrow()
    await expect(adapter.social.enterChallenge('nope', 'p2')).rejects.toThrow()
  })

  it('lets a visitor see the challenge but not enter it', async () => {
    const adapter = sample(false)
    const challenge = await adapter.social.getChallenge()
    expect(challenge.fits).toEqual([])
    expect(challenge.last.winner.name).toBe('tek')
    await expect(adapter.social.enterChallenge(challenge.id, 'p2')).rejects.toThrow()
  })

  it('builds a creator’s page from their clips, videos and wins', async () => {
    const page = await sample(false).social.getCreator('kr4ken')
    expect(page?.clips.map((clip) => clip.id)).toEqual(['t1', 't6', 'l3', 'k1', 'k2', 'k3'])
    expect(page?.videos.map((clip) => clip.title)).toEqual(['Smoke and mirrors'])
    expect(page?.wins).toEqual([{ kind: 'week', gameId: 'cs2', playKind: 'clutch', times: 3 }])
  })

  it('shows a player’s posted plays and stats at their handle, whatever its case', async () => {
    const profile = await sample(false).social.getProfile('FrostByte')
    expect(profile?.player.id).toBe('frostbyte')
    expect(profile?.plays.map((clip) => clip.id).sort()).toEqual(['a1', 'm1', 'm2', 'o1', 'p4', 'p6'])
    expect(profile?.stats?.matches).toBe(21)
    expect((await sample(false).social.getProfile('kr4ken'))?.stats).toBeUndefined()
  })

  it('gives a visitor only the parts the player shows, and the player all of their own', async () => {
    // The Sharing area starts with stats shown and trust kept back.
    const visitor = await sample(false).social.getProfile('frostbyte')
    expect(visitor?.stats).toBeDefined()
    expect(visitor?.trust).toBeUndefined()
    const own = await sample(true).social.getProfile('frostbyte')
    expect(own?.stats).toBeDefined()
    expect(own?.trust).toBe('good')
  })

  it('finds clips by title, creator or map, and people by name', async () => {
    const adapter = sample(false)
    const byMap = await adapter.social.search('nuke')
    expect(byMap.clips.length).toBeGreaterThan(0)
    expect(byMap.clips.every((clip) => clip.mapId === 'nuke' || /nuke/i.test(clip.title))).toBe(true)
    const byName = await adapter.social.search('kr4')
    expect(byName.people.map((person) => person.id)).toEqual(['kr4ken'])
    expect(byName.clips.every((clip) => clip.creator.id === 'kr4ken' || /kr4/i.test(clip.title))).toBe(true)
    expect((await adapter.social.search('  ')).clips).toEqual([])
  })
})
