import { describe, expect, it } from 'vitest'
import { mapName, matchFacts, matchTitle, roundFacts, whereAndWhen } from './library'

const match = {
  gameId: 'cs2',
  mapId: 'inferno',
  sourceId: 'faceit',
  playedOn: '2026-12-05',
  score: { us: 13, them: 7 },
} as const

describe('the words for a match and a play', () => {
  it('names a match by its map and score', () => {
    expect(matchTitle(match)).toBe('Inferno 13–7')
  })

  it('says where and when in one phrase, apart from the name', () => {
    expect(whereAndWhen(match)).toBe('FACEIT, 5\u00a0Dec')
    expect(matchFacts(match)).toEqual(['Inferno 13–7', 'FACEIT, 5\u00a0Dec'])
  })

  it('puts a play in its round, with its weapon when the demo has one', () => {
    const play = { title: 'Ace through banana', round: 17, weapon: 'AK-47' }
    expect(roundFacts(play)).toEqual(['Round 17', 'AK-47'])
    expect(roundFacts({ ...play, weapon: '' })).toEqual(['Round 17'])
  })

  it('does not say the weapon again when the play is named by it', () => {
    expect(roundFacts({ title: '3K with the AK-47', round: 12, weapon: 'AK-47' })).toEqual(['Round 12'])
  })

  it('names a map the site does not know yet by its id', () => {
    expect(mapName('cs2', 'old_town')).toBe('Old town')
  })
})
