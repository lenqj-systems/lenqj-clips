import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderApp } from '../test/renderApp'

const findHeading = (name: string) => screen.findByRole('heading', { name, level: 1 }, { timeout: 5000 })

describe('the site', () => {
  it('sends a visitor who wants their plays to sign in, then back to them', async () => {
    const { user, location } = renderApp('/plays')
    await findHeading('Sign in')
    expect(location().pathname).toBe('/sign-in')
    expect(location().search).toBe('?next=%2Fplays')

    await user.click(screen.getByRole('button', { name: 'Sign in with Steam' }))
    await findHeading('My plays')
    expect(location().pathname).toBe('/plays')
    expect(document.title).toBe('My plays – LENQJ')
  })

  it('never returns to another site after signing in', async () => {
    const { location } = renderApp(`/sign-in?next=${encodeURIComponent('/\\evil.example')}`, { signedIn: true })
    await findHeading('Community')
    expect(location().pathname).toBe('/community')
  })

  it('takes a signed-in player from the homepage to the community', async () => {
    const { location } = renderApp('/', { signedIn: true })
    await findHeading('Community')
    expect(location().pathname).toBe('/community')
  })

  it('marks My plays as the current tab on Linked accounts, which sits under it', async () => {
    renderApp('/connect', { signedIn: true })
    await findHeading('Link your matches')
    const nav = screen.getByRole('navigation', { name: 'Main' })
    expect(within(nav).getByRole('link', { name: /My plays/ })).toHaveAttribute('aria-current', 'page')
    expect(within(nav).getByRole('link', { name: 'Stats' })).not.toHaveAttribute('aria-current')
  })

  it('marks Community as the current tab on a clip’s page', async () => {
    renderApp('/clips/t1', { signedIn: true })
    await findHeading('1v5 on Nuke B site, no utility left')
    const nav = screen.getByRole('navigation', { name: 'Main' })
    expect(within(nav).getByRole('link', { name: 'Community' })).toHaveAttribute('aria-current', 'page')
  })

  it('says so when a page does not exist', async () => {
    renderApp('/nope/deeper')
    expect(await findHeading('Nothing here')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Go home' })).toHaveAttribute('href', '/')
  })

  it('signs out and lands on the homepage as a visitor', async () => {
    const { user, location } = renderApp('/plays', { signedIn: true })
    await findHeading('My plays')
    await user.click(screen.getByRole('button', { name: 'frostbyte, account' }))
    await user.click(screen.getByRole('menuitem', { name: 'Sign out' }))
    await findHeading('Upload a CS2 demo, get your best plays')
    expect(location().pathname).toBe('/')
  })

  it('uploads demos from any page and shows them in My plays', async () => {
    const { user, location, container } = renderApp('/community', { signedIn: true })
    await findHeading('Community')
    const input = container.ownerDocument.querySelector<HTMLInputElement>('input[type="file"]')
    if (!input) throw new Error('The upload input is missing.')

    await user.upload(input, [new File(['demo'], 'mirage_premier.dem'), new File(['text'], 'notes.txt')])
    await findHeading('My plays')
    expect(location().pathname).toBe('/plays')

    const upload = (await screen.findByText('mirage_premier.dem')).closest('li')
    if (!upload) throw new Error('The upload has no row.')
    expect(within(upload).getByRole('progressbar', { name: 'Uploading' })).toHaveAttribute('aria-valuetext', '0%')

    const refused = screen.getByText('notes.txt').closest('li')
    if (!refused) throw new Error('The refused file has no row.')
    expect(within(refused).getByText(/This isn’t a CS2 demo/)).toBeInTheDocument()
    await user.click(within(refused).getByRole('button', { name: 'Remove notes.txt' }))
    await waitFor(() => expect(screen.queryByText('notes.txt')).not.toBeInTheDocument())
  })

  it('opens a play over the page, moves with the arrows and closes with Escape', async () => {
    const { user, location } = renderApp('/plays', { signedIn: true })
    await user.click(await screen.findByRole('button', { name: /^Watch Ace through banana, your best play/ }, { timeout: 5000 }))

    const viewer = await screen.findByRole('dialog', { name: 'Ace through banana' })
    expect(location().search).toContain('view=play')
    expect(within(viewer).getByText('6 of 7')).toBeInTheDocument()

    within(viewer).getByRole('button', { name: 'Close' }).focus()
    await user.keyboard('{ArrowRight}')
    expect(within(viewer).getByText('7 of 7')).toBeInTheDocument()
    await user.keyboard('{ArrowRight}')
    expect(within(viewer).getByText('1 of 7')).toBeInTheDocument()

    fireEvent(viewer, new Event('cancel', { cancelable: true }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(location().pathname).toBe('/plays')
    expect(location().search).not.toContain('view=')
  })

  it('says a download of sample content has no file', async () => {
    const { user } = renderApp('/plays', { signedIn: true })
    await user.click(await screen.findByRole('button', { name: /^Watch Ace through banana, your best play/ }, { timeout: 5000 }))
    const viewer = await screen.findByRole('dialog')

    await user.click(within(viewer).getByRole('button', { name: 'Download' }))
    const choices = within(viewer).getAllByRole('menuitem')
    expect(choices[0]).toHaveTextContent('16:9')
    await user.click(choices[0] as HTMLElement)
    expect(await screen.findByText('Sample content: no file to download')).toBeInTheDocument()
  })

  it('keeps the All plays tab in the address and filters by kind', async () => {
    const { user, location } = renderApp('/plays', { signedIn: true })
    await user.click(await screen.findByRole('tab', { name: /All plays/ }, { timeout: 5000 }))
    expect(location().search).toBe('?tab=all')

    const panel = screen.getByRole('tabpanel')
    await user.click(within(panel).getByRole('button', { name: /^Aces/ }))
    expect(within(panel).getAllByRole('button', { name: /^Watch / })).toHaveLength(2)
  })
})
