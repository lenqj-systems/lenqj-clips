import { describe, expect, it } from 'vitest'
import { measureOf, type SummaryMeasure } from '../../../domain/stats'
import { AIM_MEASURES, SUMMARY_MEASURES } from '../../../features/stats/measures'
import { createSampleAdapter } from '../sampleAdapter'

const signedIn = () => createSampleAdapter({ signedIn: true, paused: true, storage: null })

describe('sample stats', () => {
  it('asks for a sign-in first', async () => {
    const adapter = createSampleAdapter({ paused: true, storage: null })
    await expect(adapter.stats.getOverview('cs2')).rejects.toThrow('Sign in to see your stats.')
  })

  it('adds up to the numbers on the boards', async () => {
    const overview = await signedIn().stats.getOverview('cs2')
    if (!overview) throw new Error('No overview.')
    const read = (id: SummaryMeasure) => {
      const measure = SUMMARY_MEASURES.find(([key]) => key === id)?.[1]
      const value = measureOf(overview.summary, id)
      return measure && value !== undefined ? measure.format(value) : undefined
    }
    expect(['rating', 'kd', 'adr', 'headshots', 'winRate', 'matches'].map((id) => read(id as SummaryMeasure))).toEqual([
      '1.07',
      '1.19',
      '80',
      '49%',
      '62%',
      '21',
    ])

    const change = overview.change
    if (!change) throw new Error('No change.')
    expect(change.size).toBe(10)
    const delta = (id: SummaryMeasure) => {
      const measure = SUMMARY_MEASURES.find(([key]) => key === id)?.[1]
      const last = measureOf(change.last, id)
      const previous = measureOf(change.previous, id)
      return measure && last !== undefined && previous !== undefined ? measure.change(last - previous) : undefined
    }
    expect(['rating', 'kd', 'adr', 'headshots', 'winRate'].map((id) => delta(id as SummaryMeasure))).toEqual([
      '+0.08',
      '+0.11',
      '+4',
      '+3 pts',
      '\u221210 pts',
    ])
  })

  it('lists maps by matches, weapons by kills and the best plays first', async () => {
    const overview = await signedIn().stats.getOverview('cs2')
    if (!overview) throw new Error('No overview.')
    expect(overview.maps.map((map) => [map.mapId, map.matches, map.won, map.lost])).toEqual([
      ['inferno', 6, 5, 1],
      ['mirage', 5, 3, 2],
      ['anubis', 4, 2, 2],
      ['overpass', 3, 2, 1],
      ['ancient', 2, 1, 1],
      ['nuke', 1, 0, 1],
    ])
    expect(overview.weapons.map((weapon) => [weapon.weapon, weapon.kills])).toEqual([
      ['AK-47', 133],
      ['M4A4 / M4A1-S', 84],
      ['AWP', 59],
      ['Desert Eagle', 34],
      ['USP-S', 30],
      ['Glock-18', 19],
      ['Other', 43],
    ])
    expect(overview.bestPlayIds.slice(0, 6)).toEqual(['p6', 'a1', 'p3', 'm3', 'vtg2-3', 'inf2-1'])
    expect(overview.trust).toMatchObject({ level: 'good', matchesFinished: 21, matchesPlayed: 21, teamkills: 1, teamDamagePerMatch: 9, afkRounds: 0 })
  })

  it('reads a match round by round, with both teams', async () => {
    const detail = await signedIn().stats.getMatchStats('vtg')
    if (!detail) throw new Error('No match.')
    expect(detail.rounds.map((round) => (round.won ? 'W' : 'L')).join('')).toBe('WWLWWLLWWLWLWWLWWLWW')
    expect(detail.rounds.map((round) => round.kills).join('')).toBe('31021004103013015011')
    expect(detail.team).toHaveLength(5)
    expect(detail.opponents).toHaveLength(5)
    expect(detail.team.filter((row) => row.you).map((row) => row.name)).toEqual(['frostbyte'])
    expect(await signedIn().stats.getMatchStats('nope')).toBeUndefined()
  })

  it('opens a map’s positions from five matches, and counts its kills by area', async () => {
    const positions = await signedIn().stats.getPositions('cs2')
    const inferno = positions.maps.find((map) => map.mapId === 'inferno')
    const anubis = positions.maps.find((map) => map.mapId === 'anubis')
    expect(positions.maps[0]?.mapId).toBe('inferno')
    expect(anubis).toEqual({ mapId: 'anubis', matches: 4, needed: 5 })
    const marks = inferno?.marks ?? []
    expect(marks.filter((mark) => mark.kind === 'kill')).toHaveLength(127)
    const banana = inferno?.areas?.find((area) => area.zoneId === 'banana')
    expect(banana).toMatchObject({ name: 'Banana', kills: 30, deaths: 16 })
    expect(marks.filter((mark) => mark.zoneId === 'banana' && mark.kind === 'kill')).toHaveLength(30)
  })

  it('compares aim with the matches before, as the overview does', async () => {
    const aim = await signedIn().stats.getAim('cs2')
    if (!aim) throw new Error('No aim.')
    expect(aim.changeSize).toBe(10)
    expect(aim.measures.map(({ id, value, previous }) => `${AIM_MEASURES[id].format(value)} ${AIM_MEASURES[id].change(value - (previous ?? value))}`)).toEqual([
      '512 ms \u221224 ms',
      '7.4° \u22120.6°',
      '34% +3 pts',
      '27% +1 pt',
      '81% +4 pts',
    ])
    expect(aim.reactionBins.reduce((sum, bin) => sum + bin.duels, 0)).toBe(aim.duels)
    expect(aim.placement.marks).toHaveLength(64)
  })

  it('ranks the player among their friends with their own overview numbers', async () => {
    const adapter = signedIn()
    const [friends, overview] = await Promise.all([adapter.stats.getFriends('cs2'), adapter.stats.getOverview('cs2')])
    expect(friends.friends.map((friend) => friend.player.name)).toEqual(['frostbyte', 'zyr0', 'm0rph', 'ashfall', 'mihu', 'kapa', 'd4n'])
    const you = friends.friends.find((friend) => friend.you)
    expect(you?.matches).toBe(21)
    expect(you?.values.rating).toBe(overview?.summary.rating)
    expect(friends.friends.find((friend) => friend.player.name === 'm0rph')).toMatchObject({ matches: 58, together: 2, togetherWon: 1 })
  })
})
