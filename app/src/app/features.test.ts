import { describe, expect, it } from 'vitest'
import { accountLinks, features, navFor, pathTo, safeReturn, signedInHome, visibleTo, visitorLinks } from './features'

describe('features', () => {
  it('shows each page to the people it is for', () => {
    expect(visibleTo('public', false)).toBe(true)
    expect(visibleTo('public', true)).toBe(true)
    expect(visibleTo('signedIn', true)).toBe(true)
    expect(visibleTo('signedIn', false)).toBe(false)
    expect(visibleTo('signedOut', false)).toBe(true)
    expect(visibleTo('signedOut', true)).toBe(false)
  })

  it('builds the navigation from the list, in order', () => {
    expect(navFor(true).map((feature) => feature.id)).toEqual(['community', 'plays', 'stats', 'team', 'studio'])
    expect(navFor(false).map((feature) => feature.id)).toEqual(['community'])
  })

  it('sends a signed-in player to the first page of their navigation', () => {
    expect(signedInHome()).toBe('/community')
  })

  it('links a visitor to the sections of the homepage', () => {
    expect(visitorLinks()).toEqual([
      { to: '/#clips', label: 'Clips' },
      { to: '/#fragmovies', label: 'Fragmovies' },
      { to: '/#creators', label: 'Creators' },
    ])
  })

  it('gives no address for a page that does not exist yet', () => {
    expect(pathTo('plays')).toBe('/plays')
    expect(pathTo('nowhere')).toBeUndefined()
  })

  it('fills the parts of an address', () => {
    expect(pathTo('stats-match', { matchId: 'm 1' })).toBe('/stats/matches/m%201')
    expect(pathTo('profile', { handle: 'frostbyte' })).toBe('/frostbyte')
  })

  it('lists the account menu in order, with the player in their own address', () => {
    const player = { id: 'frostbyte', name: 'frostbyte' }
    expect(accountLinks(player).map((link) => [link.label, link.to])).toEqual([
      ['Your page', '/frostbyte'],
      ['Linked accounts', '/connect'],
      ['Sharing', '/settings/sharing'],
      ['Your plan', '/settings/plan'],
    ])
  })

  it('gives every page its own address', () => {
    const paths = features.list().map((feature) => feature.path)
    expect(new Set(paths).size).toBe(paths.length)
  })

  it('returns only to addresses on this site after signing in', () => {
    expect(safeReturn('/plays?tab=all')).toBe('/plays?tab=all')
    expect(safeReturn('/community#clips')).toBe('/community#clips')
    expect(safeReturn('/')).toBe('/')
    for (const away of ['//evil.example', '/\\evil.example', '/\t/evil.example', '/\n/evil.example', 'https://evil.example', 'plays', '', null]) {
      expect(safeReturn(away), JSON.stringify(away)).toBeUndefined()
    }
  })
})
