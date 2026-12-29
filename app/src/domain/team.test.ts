import { describe, expect, it } from 'vitest'
import { ACE } from '../test/liveData'
import {
  autoTag,
  draftRecord,
  halvesOf,
  joinedNames,
  likelyPlayers,
  matchTiles,
  montageOfMatch,
  montageToMake,
  summarize,
  yourName,
  type CandidateMatch,
  type RoundFact,
  type TeamLine,
  type TeamMatch,
} from './team'
import type { TeamPlay } from './teammates'

const line = (name: string, more: Partial<TeamLine> = {}): TeamLine => ({
  name,
  kills: 20,
  deaths: 15,
  assists: 4,
  adr: 80,
  headshots: 40,
  kast: 70,
  rating: 1.1,
  openingWon: 0,
  openingLost: 0,
  clutchesWon: 0,
  clutches: 0,
  flashAssists: 0,
  ...more,
})

/** A match of these rounds: "W" and "L", with what the demo said of all of them. */
const match = (rounds: string, more: Partial<TeamMatch> = {}, fact: Omit<RoundFact, 'won'> = {}): TeamMatch => {
  const won = [...rounds].filter((one) => one === 'W').length
  return {
    matchId: `m-${rounds}`,
    gameId: 'cs2',
    mapId: 'inferno',
    sourceId: 'premier',
    playedOn: '2026-12-20T19:30:00.000Z',
    score: { us: won, them: rounds.length - won },
    picture: { src: '/media/one/poster.jpg' },
    rounds: [...rounds].map((one) => ({ won: one === 'W', ...fact })),
    lines: { lenqj: line('lenqj'), mihu: line('mihu') },
    them: [],
    plays: [],
    ...more,
  }
}

const tile = (tiles: readonly { label: string; value: string; sub?: string }[], label: string) => tiles.find((one) => one.label === label)

describe('what a team’s matches add up to', () => {
  it('counts a draw as neither won nor lost', () => {
    const summary = summarize([match('WWL'), match('WL'), match('LLW')], ['lenqj', 'mihu'])
    expect(summary).toMatchObject({ matches: 3, record: { won: 1, lost: 1, drawn: 1 } })
    expect(tile(summary.tiles, 'Win rate')).toMatchObject({ value: '33%', sub: '1–1, 1 draw' })
    expect(summary.maps).toMatchObject([{ mapId: 'inferno', won: 1, lost: 1 }])
  })

  it('leaves out what the demos do not say', () => {
    const summary = summarize([match('WWL')], ['lenqj'])
    expect(summary.groups).toEqual([])
    expect(summary.maps[0]).toMatchObject({ ct: '—', t: '—' })
    expect(summary.tiles.map(({ label }) => label)).toEqual(['Win rate', 'Rounds won'])
    expect(matchTiles(match('WWL'))).toEqual([])
    expect(matchTiles(match('WWL', {}, { side: 'T' }))).toEqual([{ label: 'T side', value: '2–1' }])
  })

  it('tells a side that never won from one nobody played', () => {
    const [side] = summarize([match('LLL', {}, { side: 'CT', firstKill: false })], ['lenqj']).groups
    expect(side).toMatchObject({ label: 'By side', rows: [{ label: 'CT side', won: 0, of: 3, pct: 0 }] })
  })
})

describe('a team', () => {
  it('knows the player by the name it gave them, and who is in', () => {
    const members = [
      { id: '1', name: 'mihu', you: false, status: 'joined' as const },
      { id: '2', name: 'mihu (2)', you: true, status: 'joined' as const },
      { id: '3', name: 'd4n', you: false, status: 'invited' as const },
    ]
    expect(yourName({ members })).toBe('mihu (2)')
    expect(joinedNames({ members })).toEqual(['mihu', 'mihu (2)'])
  })

  it('has a tag made of its name', () => {
    expect(['Late Round', 'Night Shift', 'five'].map(autoTag)).toEqual(['LTR', 'NGS', 'FV'])
    expect(autoTag('!!!')).toBe('')
  })

  it('starts from the players who were there most, and more than once', () => {
    const candidate = (name: string, together: number) => ({ id: name, name, onPlatform: false, together })
    expect(likelyPlayers([candidate('a', 9), candidate('b', 7), candidate('c', 1), candidate('d', 5), candidate('e', 4), candidate('f', 3)])).toEqual(['a', 'b', 'd', 'e'])
  })

  it('counts only matches with three of the chosen players', () => {
    const matches: CandidateMatch[] = [
      { matchId: '1', won: true, plays: { you: 2, a: 1, b: 0 } },
      { matchId: '2', won: false, plays: { you: 1, a: 1 } },
    ]
    expect(draftRecord(matches, ['you', 'a', 'b'])).toMatchObject({ matches: 1, won: 1 })
  })
})

describe('the montage of a match', () => {
  const play = (by: string, round: number, kills = 3) => ({ by, round, kills })

  it('has the plays of who is in, as they happened', () => {
    const plays = [play('mihu', 9), play('lenqj', 2, 5), play('d4n', 4), play('lenqj', 14)]
    expect(montageOfMatch(plays, ['lenqj', 'mihu']).map((one) => one.round)).toEqual([2, 9, 14])
  })

  it('is no team montage with one player in it', () => {
    expect(montageOfMatch([play('lenqj', 2), play('lenqj', 14)], ['lenqj', 'mihu'])).toEqual([])
    expect(montageOfMatch([play('lenqj', 2), play('d4n', 14)], ['lenqj', 'mihu'])).toEqual([])
  })
})

describe('the montage a team can make next', () => {
  const play = (id: string, by: string, round: number): TeamPlay => ({ ...ACE, id, by, round, best: false })
  const inA = play('a1', 'lenqj', 2)
  const inB = [play('b1', 'lenqj', 4), play('b2', 'mihu', 9)]
  const team = (coming: boolean) => ({
    members: [
      { id: '1', name: 'lenqj', you: true, status: 'joined' as const },
      { id: '2', name: 'mihu', you: false, status: 'joined' as const },
    ],
    plays: Object.fromEntries([inA, ...inB].map((one) => [one.id, one])),
    matches: [
      { ...match('W'), matchId: 'a', plays: [{ by: 'lenqj', playId: 'a1', round: 2 }] },
      { ...match('W'), matchId: 'b', coming, plays: inB.map((one) => ({ by: one.by, playId: one.id, round: one.round })) },
    ],
  })

  it('is of the newest match with plays from two of them', () => {
    const next = montageToMake(team(false))
    expect([next?.match.matchId, next?.plays.map((one) => one.id)]).toEqual(['b', ['b1', 'b2']])
  })

  it('waits for plays that are still being cut', () => {
    expect(montageToMake(team(true))).toBeUndefined()
  })
})

describe('the halves of a match', () => {
  it('say their side only when the demo does', () => {
    const known = halvesOf(match('W'.repeat(13) + 'L'.repeat(3), {}, { side: 'CT' }), 12)
    expect(known.map((half) => [half.side, half.rounds.length])).toEqual([['CT', 12], ['CT', 4]])
    expect(halvesOf(match('WWL'), 12).map((half) => half.side)).toEqual([undefined])
  })
})
