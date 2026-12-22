import { describe, expect, it } from 'vitest'
import { cs2 } from '../src/games/cs2.ts'
import type { KillFacts } from '../src/games/facts.ts'

const AK: KillFacts = { weapon: 'AK-47', weaponType: 'rifle', headshot: false, wallbang: false, noScope: false, throughSmoke: false }
const kill = (change: Partial<KillFacts> = {}): KillFacts => ({ ...AK, ...change })

function words(labels: string[], kills: KillFacts[], durationSec = 10) {
  return cs2.describe({ key: 'r01', round: 1, labels, durationSec, kills })
}

describe('what a play is called', () => {
  it.each([
    [['ace'], [kill(), kill(), kill(), kill(), kill()], 'Ace', 'Ace with the AK-47', ['ace']],
    [['ace', 'clutch1v2'], [kill(), kill(), kill(), kill(), kill()], 'Ace', 'Ace with the AK-47', ['ace', 'clutch']],
    [['4k'], [kill(), kill(), kill(), kill({ weapon: 'M4A1' })], '4K', '4K with the AK-47', ['4k']],
    [['3k'], [kill({ weapon: 'M4A1' }), kill({ weapon: 'M4A1' }), kill()], '3K', '3K with the M4A1-S', ['3k']],
    [['3k'], [kill({ weapon: 'Desert Eagle', weaponType: 'pistol' }), kill({ weapon: 'Desert Eagle', weaponType: 'pistol' }), kill()], '3K', '3K with the Deagle', ['3k', 'pistol']],
    [['3k'], [kill({ headshot: true }), kill({ headshot: true }), kill({ headshot: true })], '3K', '3K, all headshots', ['3k']],
    [['clutch1v3'], [kill(), kill()], '1v3', '1v3 clutch with the AK-47', ['clutch']],
    [['3k'], [kill(), kill({ throughSmoke: true }), kill()], '3K', '3K through smoke', ['3k']],
    [['3k'], [kill({ weapon: 'AWP', weaponType: 'sniper', noScope: true }), kill({ weapon: 'AWP', weaponType: 'sniper' }), kill()], '3K', '3K with a no-scope', ['3k', 'awp']],
    [['clutch1v1'], [], '1v1', '1v1 clutch', ['clutch']],
  ])('%j', (labels, kills, tag, title, kinds) => {
    expect(words(labels, kills)).toMatchObject({ tag, title, kinds })
  })

  it('ranks them the way players do', () => {
    const weight = (...args: Parameters<typeof words>) => words(...args).weight
    const five = [kill(), kill(), kill(), kill(), kill()]
    const order = [
      weight(['ace', 'clutch1v3'], five),
      weight(['clutch1v5'], five.slice(0, 4)),
      weight(['ace'], five, 8),
      weight(['ace'], five, 30),
      weight(['clutch1v3'], five.slice(0, 3)),
      weight(['4k'], five.slice(0, 4)),
      weight(['3k'], five.slice(0, 3)),
      weight(['clutch1v1'], five.slice(0, 1)),
    ]
    expect(order).toEqual([...order].sort((a, b) => b - a))
  })
})

describe('maps', () => {
  it.each([
    ['de_inferno', 'inferno', 'Inferno'],
    ['cs_office', 'office', 'Office'],
    ['de_dust2', 'dust2', 'Dust II'],
    ['workshop/3070284539/de_cache', 'cache', 'Cache'],
    ['de_old_town', 'old_town', 'Old town'],
    ['', 'unknown', 'Unknown'],
  ])('%s', (name, id, shown) => {
    expect([cs2.mapId(name), cs2.mapName(cs2.mapId(name))]).toEqual([id, shown])
  })
})
