import { describe, expect, it } from 'vitest'
import { demoFileAccept, demoNoun, gameForFile, games, showsGameChoice } from '.'

describe('games', () => {
  it('knows a CS2 demo by its file name, in any case', () => {
    for (const name of ['match.dem', 'MATCH.DEM', 'faceit.dem.gz', 'faceit.dem.bz2', 'scrim.zip']) {
      expect(gameForFile(name)?.id).toBe('cs2')
    }
    expect(gameForFile('notes.txt')).toBeUndefined()
    expect(gameForFile('dem')).toBeUndefined()
  })

  it('offers the last part of every ending to the file picker', () => {
    expect(demoFileAccept()).toBe('.dem,.gz,.bz2,.zip')
  })

  it('names the game while it is the only one, and shows no game choice', () => {
    expect(games.size).toBe(1)
    expect(demoNoun()).toBe('CS2 demo')
    expect(showsGameChoice()).toBe(false)
  })

  it('leaves out a number the demo does not carry', () => {
    const cs2 = games.get('cs2')
    const shown = (stats: Parameters<(typeof cs2.matchStats)[number]['read']>[0]) =>
      cs2.matchStats.flatMap((stat) => {
        const value = stat.read(stats)
        return value === undefined ? [] : [stat.id]
      })
    expect(shown({ kills: 20, deaths: 10 })).toEqual(['kd'])
    expect(shown({ kills: 0, deaths: 3, headshotKills: 0 })).not.toContain('headshots')
  })

  it('gives every map a picture and places for play titles', () => {
    for (const game of games.list()) {
      for (const map of game.maps.list()) {
        expect(map.pictures.length, map.id).toBeGreaterThan(0)
        expect(map.spots.length, map.id).toBeGreaterThan(0)
      }
    }
  })
})
