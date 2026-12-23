import { screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderApp } from '../../test/renderApp'

const findHeading = (name: string | RegExp) => screen.findByRole('heading', { name, level: 1 }, { timeout: 5000 })
const T1 = '1v5 on Nuke B site, no utility left'

describe('Community', () => {
  it('moves between Discover, Top this week and Challenge, marking where you are', async () => {
    const { user, location } = renderApp('/community', { signedIn: true })
    await findHeading('Community')
    // Each tab is its own page, so the tabs are looked up again after every move.
    const tab = (name: string) => within(screen.getByRole('navigation', { name: 'Community' })).getByRole('link', { name })
    expect(tab('Discover')).toHaveAttribute('aria-current', 'page')

    await user.click(tab('Top this week'))
    expect(location().pathname).toBe('/community/top')
    expect(await screen.findByRole('group', { name: 'Kind of play' }, { timeout: 5000 })).toBeInTheDocument()
    expect(tab('Top this week')).toHaveAttribute('aria-current', 'page')
    expect(tab('Discover')).not.toHaveAttribute('aria-current')

    await user.click(tab('Challenge'))
    expect(location().pathname).toBe('/community/challenge')
    expect(await screen.findByRole('button', { name: 'Enter a play' }, { timeout: 5000 })).toBeInTheDocument()
    expect(tab('Challenge')).toHaveAttribute('aria-current', 'page')

    await user.click(tab('Discover'))
    expect(location().pathname).toBe('/community')
  })

  it('searches clips and players from the address, and clears back to the page', async () => {
    const { user, location } = renderApp('/community', { signedIn: true })
    await findHeading('Community')
    await user.type(screen.getByRole('searchbox', { name: 'Search clips and players' }), 'kr4')
    expect(location().search).toBe('?q=kr4')
    const people = await screen.findAllByRole('link', { name: /kr4ken/ }, { timeout: 5000 })
    expect(people.some((link) => link.getAttribute('href') === '/creators/kr4ken')).toBe(true)
    expect(screen.queryByRole('navigation', { name: 'Community' })).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Clear the search' }))
    expect(location().search).toBe('')
    expect(screen.getByRole('navigation', { name: 'Community' })).toBeInTheDocument()
  })

  it('ranks the week, pins the player’s best below the top six, and filters by kind of play', async () => {
    const { user } = renderApp('/community/top', { signedIn: true })
    const kinds = await screen.findByRole('group', { name: 'Kind of play' }, { timeout: 5000 })
    expect(within(kinds).getByRole('button', { name: /^All/ })).toHaveAttribute('aria-pressed', 'true')
    expect(within(kinds).getByRole('button', { name: /^All/ })).toHaveTextContent('14')
    expect(screen.getByRole('button', { name: new RegExp(`^Watch ${T1} by kr4ken, No. 1 this week`) })).toBeInTheDocument()
    const ranked = () => document.querySelector('ol[start="2"]')
    // The player's own line takes the last of the five places beside No. 1.
    expect(ranked()?.querySelectorAll('li')).toHaveLength(4)
    expect(screen.getByText('Your best this week')).toBeInTheDocument()

    await user.click(within(kinds).getByRole('button', { name: /^Aces/ }))
    expect(within(kinds).getByRole('button', { name: /^Aces/ })).toHaveAttribute('aria-pressed', 'true')
    expect(ranked()?.querySelectorAll('li')).toHaveLength(2)
  })

  it('opens a clip from the top with its +rep and comments beside the video', async () => {
    const { user } = renderApp('/community/top', { signedIn: true })
    await user.click(await screen.findByRole('button', { name: new RegExp(`^Watch ${T1} by kr4ken`) }, { timeout: 5000 }))
    const viewer = await screen.findByRole('dialog', { name: T1 })
    expect(await within(viewer).findByRole('button', { name: /^\+rep/ }, { timeout: 5000 })).toHaveAttribute('aria-pressed', 'false')
    expect(within(viewer).getByRole('link', { name: '8 comments' })).toHaveAttribute('href', '/clips/t1#comments')
  })

  it('enters one of the player’s plays in the challenge, then lets them change it', async () => {
    const { user, adapter } = renderApp('/community/challenge', { signedIn: true })
    await user.click(await screen.findByRole('button', { name: 'Enter a play' }, { timeout: 5000 }))
    const picks = screen.getByRole('group', { name: 'Your AWP plays' })
    expect(within(picks).getAllByRole('radio')).toHaveLength(3)
    await user.click(within(picks).getByText('AWP 3K from window'))
    expect(within(picks).getByRole('radio', { name: /AWP 3K from window/ })).toBeChecked()
    await user.click(screen.getByRole('button', { name: 'Enter this play' }))

    await waitFor(() => expect(screen.getAllByRole('status').map((status) => status.textContent)).toContain('You’re in with AWP 3K from window.'))
    expect((await adapter.social.getChallenge()).entered).toEqual({ playId: 'm2' })
    await user.click(screen.getByRole('button', { name: 'Change the play you entered, AWP 3K from window' }))
    expect(screen.getByRole('button', { name: 'Use this play' })).toBeDisabled()
    expect(screen.getByRole('radio', { name: /AWP 3K from window/ })).toBeChecked()
  })

  it('sends a visitor who wants to enter to sign in, and back', async () => {
    const { user, location } = renderApp('/community/challenge')
    await user.click(await screen.findByRole('button', { name: 'Enter a play' }, { timeout: 5000 }))
    await waitFor(() => expect(location().pathname).toBe('/sign-in'))
    expect(location().search).toBe('?next=%2Fcommunity%2Fchallenge')
  })
})

describe('A clip’s page', () => {
  it('gives +rep and posts a comment at the top', async () => {
    const { user, adapter } = renderApp('/clips/t1', { signedIn: true })
    await findHeading(T1)
    const rep = screen.getByRole('button', { name: /^\+rep/ })
    expect(rep).toHaveAttribute('aria-pressed', 'false')
    await user.click(rep)
    expect(rep).toHaveAttribute('aria-pressed', 'true')
    await waitFor(async () => expect((await adapter.social.getClip('t1'))?.repGiven).toBe(true))

    const post = screen.getByRole('button', { name: 'Post' })
    expect(post).toBeDisabled()
    await user.type(screen.getByRole('textbox', { name: 'Add a comment' }), 'clean')
    await user.click(post)
    expect(await screen.findByText('clean')).toBeInTheDocument()
    expect(await screen.findByRole('heading', { name: '9 comments' })).toBeInTheDocument()
  })

  it('asks a visitor to sign in to give +rep and to comment', async () => {
    renderApp('/clips/t1')
    await findHeading(T1)
    expect(screen.getByRole('link', { name: 'Sign in to comment' })).toHaveAttribute('href', '/sign-in?next=%2Fclips%2Ft1')
    expect(screen.getByRole('link', { name: /^\+rep .*, sign in to give yours$/ })).toHaveAttribute('href', '/sign-in?next=%2Fclips%2Ft1')
    expect(screen.getByText('Your demos have plays like this.')).toBeInTheDocument()
  })

  it('shows the player’s own clip without a +rep button', async () => {
    renderApp('/clips/p6', { signedIn: true })
    await findHeading('Ace through banana')
    expect(screen.queryByRole('button', { name: /^\+rep/ })).not.toBeInTheDocument()
    expect(screen.getByText(/ \+rep$/)).toBeInTheDocument()
  })

  it('says nothing is there for a clip that does not exist', async () => {
    renderApp('/clips/nope')
    await findHeading('Nothing here.')
  })
})

describe('A creator’s page', () => {
  it('shows their clips and videos', async () => {
    renderApp('/creators/kr4ken')
    await findHeading('kr4ken')
    expect(screen.getByRole('heading', { name: /^Clips \d+$/ })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /^Videos \d+$/ })).toBeInTheDocument()
    expect(screen.getByText('Clutch of the week ×3')).toBeInTheDocument()
  })

  it('says nothing is there for a creator that does not exist', async () => {
    renderApp('/creators/nope')
    await findHeading('Nothing here.')
  })
})

describe('Home', () => {
  it('still opens on the pitch, with each creator linking to their page', async () => {
    renderApp('/')
    await findHeading('Upload a demo. Get your best plays.')
    const creators = await screen.findByRole('region', { name: 'Creators' }, { timeout: 5000 })
    expect(within(creators).getByRole('link', { name: 'kr4ken' })).toHaveAttribute('href', '/creators/kr4ken')
  })
})
