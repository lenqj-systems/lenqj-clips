import { describe, expect, it } from 'vitest'
import { createSampleAdapter } from '../../data/sample/sampleAdapter'
import { commentCount, personLine, repLine, shortAgo, timeLeft, viewsAndRep, winLabel } from './words'

const NOW = Date.parse('2026-12-21T12:00:00Z')
const at = (ms: number) => new Date(NOW + ms).toISOString()
const MIN = 60_000
const HOUR = 60 * MIN
const DAY = 24 * HOUR

describe('community words', () => {
  it('says how long ago, in short', () => {
    expect(shortAgo(at(-20_000), NOW)).toBe('Now')
    expect(shortAgo(at(-5 * MIN), NOW)).toBe('5 min')
    expect(shortAgo(at(-3 * HOUR), NOW)).toBe('3 h')
    expect(shortAgo(at(-2 * DAY), NOW)).toBe('2 d')
    expect(shortAgo(at(-15 * DAY), NOW)).toBe('2 w')
    // A clock a little ahead of the server's never reads as the future.
    expect(shortAgo(at(MIN), NOW)).toBe('Now')
  })

  it('says how long a challenge has left', () => {
    expect(timeLeft(at(3 * DAY + HOUR), NOW)).toBe('3 days left')
    expect(timeLeft(at(DAY + HOUR), NOW)).toBe('1 day left')
    expect(timeLeft(at(5 * HOUR + MIN), NOW)).toBe('5 h left')
    expect(timeLeft(at(10 * MIN), NOW)).toBe('Ends soon')
    expect(timeLeft(at(-HOUR), NOW)).toBe('Ends soon')
  })

  it('names wins, once or many times', () => {
    expect(winLabel({ kind: 'week', gameId: 'cs2', playKind: 'clutch', times: 3 })).toBe('Clutch of the week ×3')
    expect(winLabel({ kind: 'week', gameId: 'cs2', playKind: 'ace', times: 1 })).toBe('Ace of the week')
    expect(winLabel({ kind: 'challenge', title: 'Knife only', times: 1 })).toBe('Won Knife only')
  })

  it('sums a person up in one line and leaves out what they have none of', () => {
    expect(personLine(268_000, [[6, 'clip'], [1, 'video']])).toBe('268K followers · 6 clips · 1 video')
    expect(personLine(1, [[0, 'clip'], [0, 'video']])).toBe('1 follower')
  })

  it('counts comments, and says so when there are none', () => {
    expect(commentCount(8)).toBe('8 comments')
    expect(commentCount(1)).toBe('1 comment')
    expect(commentCount(0)).toBe('No comments yet.')
  })

  it('puts +rep first and the map after, only when there is one', async () => {
    const thread = await createSampleAdapter({ paused: true, storage: null }).social.getClip('t1')
    if (!thread) throw new Error('t1 is in the seed')
    const clip = { ...thread.clip, rep: 61_234, views: 2_400_000 }
    expect(repLine({ ...clip, mapId: 'nuke' })).toBe('61.2K +rep · Nuke')
    expect(repLine({ ...clip, mapId: undefined })).toBe('61.2K +rep')
    expect(viewsAndRep(clip)).toBe('2.4M views · 61.2K +rep')
  })
})
