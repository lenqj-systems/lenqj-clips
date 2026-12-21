import { screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderApp } from '../../test/renderApp'

const T = { timeout: 5000 }
const open = (path: string) => renderApp(path, { signedIn: true })

describe('stats', () => {
  it('shows the overview and opens a match from the list', async () => {
    const { user, location } = open('/stats')
    expect(await screen.findByRole('heading', { name: 'frostbyte', level: 1 }, T)).toBeInTheDocument()
    await waitFor(() => expect(document.title).toBe('Stats · LENQJ'))
    expect(await screen.findByText('21 matches · 28 Oct to 5 Dec', undefined, T)).toBeInTheDocument()
    expect(screen.getByText('Change: your last 10 matches against the 10 before')).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'Trust: good, third of 4 levels' })).toBeInTheDocument()

    const list = screen.getByRole('region', { name: 'Matches' })
    expect(within(list).getAllByRole('link')).toHaveLength(8)
    await user.click(within(list).getByRole('button', { name: 'Show all 21' }))
    expect(within(list).getAllByRole('link')).toHaveLength(21)

    const [first] = within(list).getAllByRole('link')
    if (!first) throw new Error('No match link.')
    await user.click(first)
    expect(location().pathname).toBe('/stats/matches/vtg')
    expect(await screen.findByRole('heading', { name: 'Your team' }, T)).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Their team' })).toBeInTheDocument()
    expect(screen.getByRole('rowheader', { name: /frostbyte/ })).toBeInTheDocument()
    expect(screen.getByText('Change: this match against your average')).toBeInTheDocument()
  })

  it('opens a play from its round in the match', async () => {
    const { user, location } = open('/stats/matches/vtg')
    const [watch] = await screen.findAllByRole('button', { name: /^Watch your play: / }, T)
    if (!watch) throw new Error('No play in the rounds.')
    await user.click(watch)
    expect(await screen.findByRole('dialog', undefined, T)).toBeInTheDocument()
    expect(location().search).toContain('view=play')
  })

  it('goes through the views with the tabs', async () => {
    const { user, location } = open('/stats')
    const tabs = await screen.findByRole('navigation', { name: 'Stats' }, T)
    await user.click(within(tabs).getByRole('link', { name: 'Aim' }))
    expect(location().pathname).toBe('/stats/aim')
    expect(await screen.findByRole('heading', { name: 'Reaction time' }, T)).toBeInTheDocument()
    const nav = () => screen.getByRole('navigation', { name: 'Stats' })
    expect(within(nav()).getByRole('link', { name: 'Aim' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('listitem', { name: '500–600 ms: 133 duels' })).toBeInTheDocument()
    expect(screen.getByRole('listitem', { name: '800 and over ms: 29 duels' })).toBeInTheDocument()
    expect(screen.getByText('Enemies show up above your crosshair 3 times in 4. Aim a little higher.')).toBeInTheDocument()
    expect(screen.getByRole('list', { name: 'Your fastest' })).toBeInTheDocument()
    expect(screen.getByText('212 ms · Inferno 13–7')).toBeInTheDocument()

    await user.click(within(nav()).getByRole('link', { name: 'Friends' }))
    expect(location().pathname).toBe('/stats/friends')
    await screen.findByRole('heading', { name: 'You vs m0rph' }, T)
    await user.click(within(nav()).getByRole('link', { name: 'Overview' }))
    expect(location().pathname).toBe('/stats')
  })

  it('picks an area of the map and shows its plays, by side and kind', async () => {
    const { user } = open('/stats/positions')
    expect(await screen.findByText('127 kills on Inferno', undefined, T)).toBeInTheDocument()
    const maps = screen.getByRole('group', { name: 'Map' })
    expect(within(maps).getByRole('button', { name: /^Inferno/ })).toHaveAttribute('aria-pressed', 'true')

    // The busiest area is picked first.
    expect(screen.getByRole('heading', { name: 'Banana', level: 2 })).toBeInTheDocument()
    expect(screen.getByText('30 kills · 16 deaths')).toBeInTheDocument()
    expect(screen.getByRole('list', { name: 'Plays from Banana' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /^B site: 22 kills, 10 deaths, 3 plays$/ }))
    expect(screen.getByRole('heading', { name: 'B site', level: 2 })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /^B site: 22 kills, 10 deaths$/ })).toHaveAttribute('aria-pressed', 'true')

    await user.click(within(screen.getByRole('group', { name: 'Show' })).getByRole('button', { name: 'Deaths' }))
    expect(screen.getByRole('group', { name: 'Inferno: where you die. Pick an area to see its plays.' })).toBeInTheDocument()
    await user.click(within(screen.getByRole('group', { name: 'Side' })).getByRole('button', { name: 'T' }))
    expect(screen.getByText(/deaths on Inferno · T side$/)).toBeInTheDocument()

    await user.click(within(maps).getByRole('button', { name: /^Anubis/ }))
    expect(screen.getByText('Play one more match on Anubis to see where you kill.')).toBeInTheDocument()
    expect(screen.getByText('4 of 5 matches')).toBeInTheDocument()
  })

  it('ranks friends by any measure and compares one with the player', async () => {
    const { user } = open('/stats/friends')
    expect(await screen.findByRole('heading', { name: 'You vs m0rph' }, T)).toBeInTheDocument()
    const versus = screen.getByRole('region', { name: 'You vs m0rph' })
    expect(within(versus).getByRole('rowheader', { name: 'Rating' })).toBeInTheDocument()
    expect(within(versus).getByText('2 matches together · 1 won')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: '2. zyr0, Rating 1.12. Compare with you' }))
    expect(screen.getByRole('heading', { name: 'You vs zyr0' })).toBeInTheDocument()
    expect(screen.getByText('21 matches together · 13 won')).toBeInTheDocument()

    await user.click(within(screen.getByRole('group', { name: 'Compare by' })).getByRole('button', { name: 'Reaction' }))
    expect(screen.getByRole('button', { name: '1. m0rph, Reaction 476 ms. Compare with you' })).toBeInTheDocument()
    expect(screen.getByRole('group', { name: '3. You, Reaction 512 ms' })).toBeInTheDocument()
  })
})
