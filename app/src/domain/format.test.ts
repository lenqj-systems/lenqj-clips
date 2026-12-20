import { describe, expect, it } from 'vitest'
import { ago, compact, count, duration, fileSize, list, score, shortDate } from './format'

describe('format', () => {
  it('reads lengths as minutes and seconds', () => {
    expect(duration(101)).toBe('1:41')
    expect(duration(8)).toBe('0:08')
    expect(duration(-3)).toBe('0:00')
  })

  it('shortens big numbers', () => {
    expect(compact(2_400_000)).toBe('2.4M')
    expect(compact(988_000)).toBe('988K')
    expect(compact(940)).toBe('940')
  })

  it('writes a date as day and month', () => {
    expect(shortDate('2026-12-05')).toBe('5 Dec')
    expect(shortDate('2026-12-05T23:30:00Z')).toBe('5 Dec')
  })

  it('sizes files', () => {
    expect(fileSize(182_000_000)).toBe('182 MB')
    expect(fileSize(1_400_000_000)).toBe('1.4 GB')
    expect(fileSize(400)).toBe('1 KB')
  })

  it('says how long ago something happened', () => {
    const now = Date.parse('2026-12-20T12:00:00Z')
    const at = (minutes: number) => new Date(now - minutes * 60_000).toISOString()
    const day = 24 * 60
    expect(ago(at(0), now)).toBe('Just now')
    expect(ago(at(18), now)).toBe('18 min ago')
    expect(ago(at(120), now)).toBe('2 h ago')
    expect(ago(at(day), now)).toBe('Yesterday')
    expect(ago(at(3 * day), now)).toBe('3 days ago')
    expect(ago(at(7 * day), now)).toBe('1 week ago')
    expect(ago(at(15 * day), now)).toBe('2 weeks ago')
    expect(ago(at(31 * day), now)).toBe('1 month ago')
    expect(ago(at(65 * day), now)).toBe('2 months ago')
    expect(ago(new Date(now + 60_000).toISOString(), now)).toBe('Just now')
  })

  it('counts with the right word', () => {
    expect(count(1, 'play')).toBe('1 play')
    expect(count(7, 'play')).toBe('7 plays')
    expect(count(2, 'match', 'matches')).toBe('2 matches')
  })

  it('writes scores with an en dash and lists in words', () => {
    expect(score(13, 7)).toBe('13–7')
    expect(list(['Steam'])).toBe('Steam')
    expect(list(['Steam', 'FACEIT'])).toBe('Steam and FACEIT')
    expect(list(['A', 'B', 'C'])).toBe('A, B, and C')
  })
})
