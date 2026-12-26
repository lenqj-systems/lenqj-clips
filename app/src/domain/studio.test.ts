import { describe, expect, it } from 'vitest'
import { montageLength, montageName } from './studio'

describe('a montage before it is made', () => {
  it('is named by its biggest plays, each kind once', () => {
    expect(montageName([{ tag: '3K', kills: 3 }, { tag: 'Ace', kills: 5 }, { tag: '3K', kills: 3 }, { tag: '4K', kills: 4 }, { tag: '1v2', kills: 2 }])).toBe('Ace, 4K, and 3K montage')
    expect(montageName([{ tag: 'Ace', kills: 5 }])).toBe('Ace montage')
  })

  it('is as long as its plays with the intro and the outro', () => {
    expect(montageLength([12, 12, 10])).toBe(43)
  })
})
