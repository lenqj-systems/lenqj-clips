import { describe, expect, it } from 'vitest'
import type { Clip, Creator, Match, Play, Player } from '../domain/types'
import { clipItem, clipLine, killLine, matchLine, montageItem, playItem } from './items'

const picture = { src: '' }
const creator: Creator = { id: 'nyx', name: 'nyx', followers: 1200, following: false }
const player: Player = { id: 'frostbyte', name: 'frostbyte' }

const clip = (extra: Partial<Clip> = {}): Clip => ({
  id: 'c1',
  kind: 'clip',
  title: 'Deagle one tap',
  creator,
  gameId: 'cs2',
  mapId: 'nuke',
  views: 2_400_000,
  rep: 900,
  durationSec: 14,
  picture,
  postedAt: '2026-12-20T10:00:00Z',
  ...extra,
})

const match: Match = {
  id: 'm1',
  gameId: 'cs2',
  mapId: 'inferno',
  sourceId: 'faceit',
  playedOn: '2026-12-05',
  score: { us: 13, them: 7 },
  stats: { kills: 25, deaths: 14 },
  playIds: ['p1', 'p2'],
  isNew: false,
  picture,
  montage: { id: 'mt1', matchId: 'm1', durationSec: 101, playIds: ['p1', 'p2'], posted: false, picture },
}

const play: Play = {
  id: 'p1',
  matchId: 'm1',
  gameId: 'cs2',
  mapId: 'inferno',
  tag: 'Ace',
  kinds: ['ace'],
  title: 'Ace through banana',
  round: 17,
  weapon: 'AK-47',
  kills: 5,
  durationSec: 21,
  picture,
  best: true,
}

describe('viewer items', () => {
  it('counts kills in words', () => {
    expect(killLine({ kills: 5, durationSec: 21 })).toBe('5 kills in 21 seconds')
    expect(killLine({ kills: 1, durationSec: 6 })).toBe('1 kill')
  })

  it('names a match by map, score, where and when', () => {
    expect(matchLine(match)).toBe('Inferno 13–7 · FACEIT · 5\u00a0Dec')
  })

  it('describes a play on the band and offers the player its download', () => {
    const item = playItem(play, match, player)
    expect(item.key).toBe('play:p1')
    expect(item.band.meta).toBe('Inferno, round 17 · AK-47 · 5 kills in 21 seconds')
    expect(item.line).toBe('Inferno 13–7 · FACEIT · 5\u00a0Dec')
    expect(item.actions).toEqual({ kind: 'own', download: { kind: 'play', id: 'p1' } })
  })

  it('makes a montage item only when the match has a montage', () => {
    expect(montageItem(match, player)?.band.meta).toBe('Montage · 2 plays · 1:41')
    expect(montageItem({ ...match, montage: undefined }, player)).toBeUndefined()
  })

  it('gives a clip its views and map, and a fragmovie its kind', () => {
    expect(clipLine(clip())).toBe('2.4M views · Nuke')
    expect(clipLine(clip({ kind: 'fragmovie', views: 3_400_000 }))).toBe('Fragmovie · 3.4M views')
    expect(clipLine(clip({ mapId: undefined }))).toBe('2.4M views')
  })

  it('offers a community clip its creator to follow', () => {
    const item = clipItem(clip(), Date.parse('2026-12-20T12:00:00Z'))
    expect(item.line).toBe('2.4M views · Nuke · 2 h ago')
    expect(item.actions).toEqual({ kind: 'community', creator, clipId: 'c1' })
  })
})
