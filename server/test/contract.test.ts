import { readFileSync } from 'node:fs'
import { describe, expect, expectTypeOf, it } from 'vitest'
import { demoNoun, games } from '../../app/src/config/games'
import { formats } from '../../app/src/config/formats'
import type { Topic as SiteTopic } from '../../app/src/data/adapter'
import { mapName } from '../../app/src/domain/library'
import { reservedHandles } from '../../app/src/features/profile/reservedHandles'
import type { Topic } from '../src/events/hub.ts'
import { matchFacts, type KillFacts, type PlayFacts } from '../src/games/facts.ts'
import { gameOf } from '../src/games/index.ts'
import { isReserved } from '../src/players/handles.ts'
import { PARTS } from '../src/videos/videos.ts'

/** The site, the server and the engine keep their own copy of a few things. This is where they are compared. */

const RIFLE: KillFacts = { weapon: 'AK-47', weaponType: 'rifle', headshot: false, wallbang: false, noScope: false, throughSmoke: false }

function play(labels: string[], kills: KillFacts[]): PlayFacts {
  return { key: 'r01', round: 1, labels, durationSec: 10, kills }
}

describe('the site and the server agree', () => {
  it('on the games, their demos and the names of their maps', () => {
    expect(demoNoun()).toBe('CS2 demo')
    for (const game of games.list()) {
      const rules = gameOf(game.id)
      expect(rules?.demoEndings).toEqual(game.demoFiles.extensions)
      for (const map of game.maps.list()) expect(rules?.mapName(map.id)).toBe(map.name)
      expect(rules?.mapName('old_town')).toBe(mapName(game.id, 'old_town'))
    }
  })

  it('on where a match can come from', () => {
    const known = games.get('cs2').sources
    const rules = gameOf('cs2')
    const valve = ['premier', 'competitive', 'scrimcomp2v2', 'casual', 'deathmatch'].map((mode) => ['valve', mode])
    const others = ['faceit', 'esea', 'esl', 'matchzy', 'ebot', 'pracc', 'perfectworld', '5eplay', 'renown', 'unknown', ''].map((source) => [source, 'competitive'])
    const ids = [...valve, ...others].map(([source = '', mode = '']) => rules?.sourceId(source, mode) ?? '')
    for (const id of ids) expect(known.has(id), id).toBe(true)
    expect(new Set(ids)).toEqual(new Set(known.list().map((source) => source.id)))
  })

  it('on the kinds of plays', () => {
    const known = games.get('cs2').playKinds
    const many = (n: number, kill = RIFLE) => Array.from({ length: n }, () => kill)
    const plays = [
      play(['ace'], many(5)),
      play(['4k'], many(4)),
      play(['3k'], many(3, { ...RIFLE, weapon: 'AWP', weaponType: 'sniper' })),
      play(['clutch1v3'], many(2, { ...RIFLE, weapon: 'Glock-18', weaponType: 'pistol' })),
      play(['3k'], [...many(2), { ...RIFLE, weapon: 'Knife', weaponType: 'melee' }]),
    ]
    const kinds = plays.flatMap((one) => gameOf('cs2')?.describe(one).kinds ?? [])
    expect(new Set(kinds)).toEqual(new Set(known.list().map((kind) => kind.id)))
  })

  it('on the formats a video comes in', () => {
    expect(Object.keys(PARTS)).toEqual(expect.arrayContaining(formats.list().map((format) => format.id)))
  })

  it('on the words no player can have as their address', () => {
    for (const word of reservedHandles()) expect(isReserved(word), word).toBe(true)
  })

  it('on what live updates are called', () => {
    expectTypeOf<Topic>().toExtend<SiteTopic>()
  })
})

describe('the engine and the server agree', () => {
  it('on what is said about a match', () => {
    // The engine's tests keep this file true to what it sends.
    const example: unknown = JSON.parse(readFileSync(new URL('../../engine/tests/facts.json', import.meta.url), 'utf8'))
    const facts = matchFacts.parse(example)
    expect(facts).toEqual(example)
    expect(facts.plays.map((one) => gameOf(facts.gameId)?.describe(one).title)).toEqual(['Ace with a wallbang', '1v3 clutch with a no-scope'])
  })
})
