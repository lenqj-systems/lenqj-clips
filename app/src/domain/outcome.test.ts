import { describe, expect, it } from 'vitest'
import { outcomeOf, recordOf, recordText, shortRecord } from './outcome'

describe('how a match ended', () => {
  it('is a win, a loss or a draw', () => {
    expect(outcomeOf({ us: 13, them: 7 })).toBe('win')
    expect(outcomeOf({ us: 9, them: 13 })).toBe('loss')
    expect(outcomeOf({ us: 12, them: 12 })).toBe('draw')
  })

  it('is said with its draws, and with the draws alone when nothing was decided', () => {
    expect(recordText({ won: 11, lost: 5, drawn: 0 })).toBe('11–5')
    expect(recordText({ won: 3, lost: 1, drawn: 1 })).toBe('3–1, 1 draw')
    expect(recordText({ won: 0, lost: 0, drawn: 2 })).toBe('2 draws')
    expect(shortRecord({ won: 3, lost: 1, drawn: 1 })).toBe('3–1')
    expect(shortRecord({ won: 0, lost: 0, drawn: 1 })).toBe('1 draw')
  })

  it('counts a draw as neither won nor lost', () => {
    const scores = [
      { us: 13, them: 7 },
      { us: 12, them: 12 },
      { us: 9, them: 13 },
      { us: 16, them: 14 },
    ]
    expect(recordOf(scores)).toEqual({ won: 2, lost: 1, drawn: 1 })
    expect(recordOf([])).toEqual({ won: 0, lost: 0, drawn: 0 })
  })
})
