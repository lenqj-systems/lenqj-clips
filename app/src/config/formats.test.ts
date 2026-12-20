import { describe, expect, it } from 'vitest'
import { formats, formatsFirstFor } from './formats'

describe('formats', () => {
  it('lists the shape that fits the screen first', () => {
    expect(formatsFirstFor(true).map((format) => format.label)).toEqual(['9:16', '16:9'])
    expect(formatsFirstFor(false).map((format) => format.label)).toEqual(['16:9', '9:16'])
  })

  it('keeps the registry in its own order', () => {
    formatsFirstFor(true)
    expect(formats.list()[0]?.id).toBe('wide')
  })
})
