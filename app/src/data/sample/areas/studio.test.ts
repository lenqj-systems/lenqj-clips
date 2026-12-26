import { afterEach, describe, expect, it } from 'vitest'
import { emptySlots } from '../../../domain/studio'
import { createSampleAdapter, type SampleAdapter } from '../sampleAdapter'

let adapter: SampleAdapter | undefined
const open = (options: Parameters<typeof createSampleAdapter>[0] = {}) => {
  adapter = createSampleAdapter({ paused: true, storage: null, signedIn: true, ...options })
  return adapter
}
afterEach(() => adapter?.dispose())

/** Waits until `check` holds, on a fast pretend server. */
async function until(check: () => Promise<boolean>, ms = 3000) {
  const end = Date.now() + ms
  while (!(await check())) {
    if (Date.now() > end) throw new Error('Timed out.')
    await new Promise((resolve) => setTimeout(resolve, 10))
  }
}

describe('sample studio', () => {
  it('fills every edit with the player’s own plays, and says what a short one misses', async () => {
    const { studio, getLibrary } = open()
    const library = await getLibrary()
    const edits = await studio.getEdits()
    expect(edits.map((e) => e.id)).toEqual(['redline', 'cold', 'last', 'long', 'onetap', 'blind'])
    for (const edit of edits) {
      const ids = edit.slots.flatMap((slot) => (slot.playId ? [slot.playId] : []))
      expect(new Set(ids).size, edit.id).toBe(ids.length)
      for (const id of ids) expect(library.plays[id], `${edit.id}: ${id}`).toBeDefined()
      if (edit.short) {
        expect(emptySlots(edit), edit.id).toBeGreaterThan(0)
        expect(edit.short.have).toBeLessThan(edit.short.need)
      } else {
        expect(emptySlots(edit), edit.id).toBe(0)
      }
    }
    expect(edits.some((e) => e.short)).toBe(true)
  })

  it('swaps a play for another of the same kind, and back again', async () => {
    const { studio } = open()
    const edit = (await studio.getEdits()).find((e) => !e.short && e.slots.some((s) => s.swappable))
    if (!edit) throw new Error('No edit with a play to swap.')
    const slot = edit.slots.findIndex((s) => s.swappable)
    const before = edit.slots[slot]?.playId
    await studio.swapEditPlay(edit.id, slot)
    const after = (await studio.getEdits()).find((e) => e.id === edit.id)?.slots[slot]?.playId
    expect(after).toBeDefined()
    expect(after).not.toBe(before)
  })

  it('takes one of the month’s videos for each new video, stops at the limit and gives one back on cancel', async () => {
    const { studio, plan } = open()
    expect((await plan.getPlan()).videosUsed).toBe(1)
    const [first, second] = (await studio.getEdits()).filter((e) => !e.short)
    if (!first || !second) throw new Error('Two full edits needed.')

    expect(await studio.makeVideo({ kind: 'edit', editId: first.id })).toEqual({ kind: 'making' })
    expect((await plan.getPlan()).videosUsed).toBe(2)
    expect(await studio.makeVideo({ kind: 'edit', editId: second.id })).toEqual({ kind: 'making' })
    expect((await plan.getPlan()).videosUsed).toBe(3)

    const library = await adapter!.getLibrary()
    const plays = Object.keys(library.plays).slice(0, 3)
    await studio.setMix({ playIds: plays, music: 'phonk', title: '' })
    expect(await studio.makeVideo({ kind: 'mix' })).toEqual({ kind: 'limit', nextFree: '2027-01-01' })
    expect((await plan.getPlan()).videosUsed).toBe(3)

    await studio.cancelVideo({ kind: 'edit', editId: second.id })
    expect((await plan.getPlan()).videosUsed).toBe(2)
    expect((await studio.getVideo({ kind: 'edit', editId: second.id }))?.job).toEqual({ state: 'idle' })
    expect(await studio.makeVideo({ kind: 'mix' })).toEqual({ kind: 'making' })
  })

  it('keeps an edit’s plays once it is made, while new demos come in', async () => {
    const { studio } = open({ paused: false, tickMs: 20 })
    const [edit] = (await studio.getEdits()).filter((e) => !e.short)
    if (!edit) throw new Error('No full edit.')
    await studio.makeVideo({ kind: 'edit', editId: edit.id })
    const kept = edit.slots.map((slot) => slot.playId)
    await until(async () => (await studio.getVideo({ kind: 'edit', editId: edit.id }))?.job.state === 'ready')
    // Long enough for the pretend server to finish more demos.
    await new Promise((resolve) => setTimeout(resolve, 400))
    const now = (await studio.getEdits()).find((e) => e.id === edit.id)
    expect(now?.slots.map((slot) => slot.playId)).toEqual(kept)
    expect((await studio.getVideo({ kind: 'edit', editId: edit.id }))?.job).toEqual({ state: 'ready' })
  })

  it('makes a video, and making the same one again is free; other plays make it new', async () => {
    const { studio, plan } = open({ paused: false, tickMs: 40 })
    const library = await adapter!.getLibrary()
    const [a, b, c] = Object.keys(library.plays)
    if (!a || !b || !c) throw new Error('Three plays needed.')
    await studio.setMix({ playIds: [a, b], music: 'phonk', title: '' })
    await studio.makeVideo({ kind: 'mix' })
    await until(async () => (await studio.getVideo({ kind: 'mix' }))?.job.state === 'ready')
    const used = (await plan.getPlan()).videosUsed

    // The same plays in another order, with other music: no new video.
    await studio.setMix({ playIds: [b, a], music: 'dnb', title: '' })
    expect(await studio.makeVideo({ kind: 'mix' })).toEqual({ kind: 'making' })
    expect((await plan.getPlan()).videosUsed).toBe(used)

    // Another play in it: a new video.
    await studio.setMix({ playIds: [a, b, c], music: 'dnb', title: '' })
    await studio.makeVideo({ kind: 'mix' })
    expect((await plan.getPlan()).videosUsed).toBe(used + 1)
  })

  it('treats plays and montages as made already, and never charges a new look for them', async () => {
    const { studio, plan, getLibrary } = open()
    const library = await getLibrary()
    const playId = Object.keys(library.plays)[0]
    if (!playId) throw new Error('No play.')
    const ref = { kind: 'play', playId } as const
    const video = await studio.getVideo(ref)
    expect(video?.job).toEqual({ state: 'ready' })
    await studio.saveVideo(ref, { ...video!.settings, hud: 'off' }, false)
    expect(await studio.makeVideo(ref)).toEqual({ kind: 'making' })
    expect((await plan.getPlan()).videosUsed).toBe(1)
  })

  it('cuts kills from a match round by round', async () => {
    const { studio, getLibrary } = open()
    const [match] = (await getLibrary()).matches
    if (!match) throw new Error('No match.')
    const kills = await studio.getMatchKills(match.id)
    expect(kills?.rounds).toHaveLength(match.score.us + match.score.them)
    const total = kills?.rounds.reduce((sum, round) => sum + round.kills.length, 0)
    expect(total).toBe(match.stats.kills)
    expect(await studio.getMatchKills('nope')).toBeUndefined()

    const picked = kills!.rounds.flatMap((round) => round.kills).slice(0, 4).map((kill) => kill.id)
    await studio.setCut(match.id, picked, 'none')
    expect((await studio.getDrafts()).cuts[match.id]?.killIds).toEqual(picked)
  })

  it('keeps the loadout, and Back to default leaves every slot on the game’s own skin', async () => {
    const { studio } = open()
    const loadout = await studio.getLoadout()
    const slot = loadout.groups.flatMap((g) => g.slots).find((s) => !loadout.picks[s.id] && s.options.length > 1)
    const skin = slot?.options[1]
    if (!slot || !skin) throw new Error('No empty slot.')
    await studio.setLoadoutSkin(slot.id, skin)
    expect((await studio.getLoadout()).picks[slot.id]).toBe(skin)
    expect(Object.keys(loadout.picks).length).toBeGreaterThan(0)
    await studio.resetLoadout()
    expect((await studio.getLoadout()).picks).toEqual({})
  })
})
