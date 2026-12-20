import { describe, expect, it } from 'vitest'
import { createRegistry } from './registry'

const maps = () =>
  createRegistry('map', [
    { id: 'inferno', name: 'Inferno' },
    { id: 'nuke', name: 'Nuke' },
  ])

describe('registry', () => {
  it('lists entries in the order they were registered', () => {
    expect(maps().list().map((map) => map.id)).toEqual(['inferno', 'nuke'])
  })

  it('finds an entry by id, and names the kind that is missing', () => {
    const list = maps()
    expect(list.get('nuke').name).toBe('Nuke')
    expect(list.find('vertigo')).toBeUndefined()
    expect(list.find(undefined)).toBeUndefined()
    expect(() => list.get('vertigo')).toThrow('There is no map "vertigo".')
  })

  it('refuses an id registered twice', () => {
    expect(() => maps().register({ id: 'nuke', name: 'Nuke again' })).toThrow('The map "nuke" is already registered.')
  })

  it('grows by registering, without touching what is there', () => {
    const list = maps().register({ id: 'ancient', name: 'Ancient' })
    expect(list.size).toBe(3)
    expect(list.has('ancient')).toBe(true)
    expect(list.list()[0]?.id).toBe('inferno')
  })
})
