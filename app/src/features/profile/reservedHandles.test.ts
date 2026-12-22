import { describe, expect, it } from 'vitest'
import { features } from '../../app/features'
import { isReservedHandle, reservedHandles } from './reservedHandles'

describe('reserved handles', () => {
  it('reserves the first word of every fixed path, so no handle can hide a page', () => {
    const words = reservedHandles()
    for (const word of ['community', 'plays', 'stats', 'team', 'studio', 'premium', 'settings', 'connect', 'clips', 'creators', 'sign-in']) {
      expect(words, word).toContain(word)
    }
    for (const feature of features.list()) {
      const first = feature.path.split('/').find(Boolean)
      if (first && !first.startsWith(':')) expect(words).toContain(first.toLowerCase())
    }
  })

  it('leaves out parameters and the root', () => {
    const words = reservedHandles()
    expect([...words].some((word) => word.startsWith(':'))).toBe(false)
    expect(words.has('')).toBe(false)
  })

  it('reads a handle whatever its case', () => {
    expect(isReservedHandle('Settings')).toBe(true)
    expect(isReservedHandle('frostbyte')).toBe(false)
  })
})
