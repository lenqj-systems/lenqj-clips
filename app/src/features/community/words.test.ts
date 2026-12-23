import { describe, expect, it } from 'vitest'
import { createSampleAdapter } from '../../data/sample/sampleAdapter'
import { repFacts, timeLeft, viewsAndRep, winLabel } from './words'

const NOW = Date.parse('2026-12-21T12:00:00Z')
const at = (ms: number) => new Date(NOW + ms).toISOString()
const MIN = 60_000
const HOUR = 60 * MIN
const DAY = 24 * HOUR

describe('community words', () => {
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

  it('puts +rep first and the map after, only when there is one', async () => {
    const thread = await createSampleAdapter({ paused: true, storage: null }).social.getClip('t1')
    if (!thread) throw new Error('t1 is in the seed')
    const clip = { ...thread.clip, title: 'Deagle one tap', rep: 61_234, views: 2_400_000 }
    expect(repFacts({ ...clip, mapId: 'nuke' })).toEqual(['61.2K +rep', 'Nuke'])
    expect(repFacts({ ...clip, mapId: 'nuke', title: '1v5 on Nuke' })).toEqual(['61.2K +rep'])
    expect(repFacts({ ...clip, mapId: undefined })).toEqual(['61.2K +rep'])
    expect(viewsAndRep(clip)).toEqual(['2.4M views', '61.2K +rep'])
  })
})
