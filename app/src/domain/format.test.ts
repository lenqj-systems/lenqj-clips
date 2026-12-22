import { describe, expect, it } from 'vitest'
import { ago, amount, compact, count, duration, fileSize, followers, known, list, postedAgo, rep, said, score, shortAgo, shortDate, views } from './format'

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
    expect(shortDate('2026-12-05')).toBe('5\u00a0Dec')
    // Half past one at night where the tests run (vite.config.ts).
    expect(shortDate('2026-12-05T23:30:00Z')).toBe('6\u00a0Dec')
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
    expect(postedAgo(at(3 * day), now)).toBe('Posted 3 days ago')
    expect(postedAgo(at(day), now)).toBe('Posted yesterday')
  })

  it('says how long ago in short, for comments', () => {
    const now = Date.parse('2026-12-20T12:00:00Z')
    const at = (minutes: number) => new Date(now - minutes * 60_000).toISOString()
    const day = 24 * 60
    expect(shortAgo(at(0.3), now)).toBe('Now')
    expect(shortAgo(at(5), now)).toBe('5 min')
    expect(shortAgo(at(3 * 60), now)).toBe('3 h')
    expect(shortAgo(at(2 * day), now)).toBe('2 d')
    expect(shortAgo(at(15 * day), now)).toBe('2 w')
    // A clock a little ahead of the server's never reads as the future.
    expect(shortAgo(at(-1), now)).toBe('Now')
  })

  it('counts with the right word', () => {
    expect(count(1, 'play')).toBe('1 play')
    expect(count(7, 'play')).toBe('7 plays')
    expect(count(2, 'match', 'matches')).toBe('2 matches')
    expect(views(1)).toBe('1 view')
    expect(views(0)).toBe('0 views')
    expect(views(2_400_000)).toBe('2.4M views')
    expect(followers(1)).toBe('1 follower')
    expect(followers(268_000)).toBe('268K followers')
    expect(rep(61_234)).toBe('61.2K +rep')
  })

  it('keeps the facts there are, a number apart from its unit', () => {
    expect(known('Round 17', '', undefined, false, 'AK-47')).toEqual(['Round 17', 'AK-47'])
    expect(amount(268_000, 'follower')).toEqual(['268K', 'followers'])
    expect(amount(1, 'play')).toEqual(['1', 'play'])
    expect(amount(2, 'match', 'matches')).toEqual(['2', 'matches'])
    expect(said(['Round 17', amount(5, 'kill')])).toBe('Round 17, 5 kills')
  })

  it('writes scores with an en dash and lists in words', () => {
    expect(score(13, 7)).toBe('13–7')
    expect(list(['Steam'])).toBe('Steam')
    expect(list(['Steam', 'FACEIT'])).toBe('Steam and FACEIT')
    expect(list(['A', 'B', 'C'])).toBe('A, B, and C')
  })
})
