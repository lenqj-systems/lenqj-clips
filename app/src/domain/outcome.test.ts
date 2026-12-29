import { describe, expect, it } from 'vitest'
import { outcomeOf, recordOf } from './outcome'

describe('how a match ended', () => {
  it('is a win, a loss or a draw', () => {
    expect(outcomeOf({ us: 13, them: 7 })).toBe('win')
    expect(outcomeOf({ us: 9, them: 13 })).toBe('loss')
    expect(outcomeOf({ us: 12, them: 12 })).toBe('draw')
  })

  it('counts a draw as neither won nor lost', () => {
    const scores = [
      { us: 13, them: 7 },
      { us: 12, them: 12 },
      { us: 9, them: 13 },
      { us: 16, them: 14 },
    ]
    expect(recordOf(scores)).toEqual({ won: 2, lost: 1 })
    expect(recordOf([])).toEqual({ won: 0, lost: 0 })
  })
})
