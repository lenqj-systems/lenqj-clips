import { screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderApp } from '../../test/renderApp'

const T = { timeout: 5000 }

describe('sharing', () => {
  it('turns Trust on, links TikTok and sends the failed upload again', async () => {
    const { user } = renderApp('/settings/sharing', { signedIn: true, tickMs: 5 })
    const page = await screen.findByRole('region', { name: 'Your page' }, T)
    await waitFor(() => expect(document.title).toBe('Sharing – LENQJ'))
    expect(page).toHaveTextContent('12K followers, 6 plays, 2 montages')
    expect(within(page).getByRole('link', { name: 'View page' })).toHaveAttribute('href', '/frostbyte')
    const trust = within(page).getByRole('switch', { name: 'Trust' })
    expect(trust).not.toBeChecked()
    await user.click(trust)
    await waitFor(() => expect(trust).toBeChecked())

    const youtube = screen.getByRole('group', { name: 'YouTube' })
    expect(within(youtube).getByText('Linked as frostbyte')).toBeInTheDocument()
    expect(within(youtube).getByRole('switch', { name: 'Montage from each demo' })).toBeChecked()

    const tiktok = screen.getByRole('group', { name: 'TikTok' })
    await user.click(within(tiktok).getByRole('button', { name: 'Link TikTok' }))
    expect(await within(tiktok).findByText('Linked as frostbyte', undefined, T)).toBeInTheDocument()
    expect(tiktok).toHaveFocus()
    expect(within(tiktok).getByRole('switch', { name: 'Best play from each demo' })).toBeChecked()
    expect(within(tiktok).getByRole('switch', { name: 'Montage from each demo' })).not.toBeChecked()

    const posted = screen.getByRole('region', { name: 'Posted' })
    const retry = within(posted).getByRole('button', { name: 'Try posting Anubis 13–9 montage again' })
    const row = retry.closest('li')
    if (!row) throw new Error('The failed upload has no row.')
    await user.click(retry)
    expect(await within(row).findByRole('progressbar', { name: 'Posting' }, T)).toHaveAttribute('aria-valuetext', '8%')
    expect(row).toHaveFocus()
  })

  it('shares a play from the viewer: its link, its story and a post to YouTube', async () => {
    const { user } = renderApp('/plays', { signedIn: true, tickMs: 5 })
    await user.click(await screen.findByRole('button', { name: /^Watch Ace through banana, your best play/ }, T))
    const viewer = await screen.findByRole('dialog', { name: 'Ace through banana' })
    // Share comes in its own chunk, a moment after the viewer.
    const share = await within(viewer).findByRole('button', { name: 'Share' }, T)
    await user.click(share)

    const panel = within(viewer).getByRole('dialog', { name: 'Share' })
    const linkTile = within(panel).getByRole('radio', { name: /^Link/ })
    expect(linkTile).toBeChecked()
    expect(linkTile).toHaveFocus()
    await user.click(within(panel).getByRole('button', { name: 'Copy link' }))
    expect(await within(panel).findByText('Link copied')).toBeInTheDocument()
    expect(await navigator.clipboard.readText()).toMatch(/\/p\/p6$/)

    // The tiles are one choice: the arrows move it.
    linkTile.focus()
    await user.keyboard('{ArrowRight}')
    expect(within(panel).getByRole('radio', { name: /^Story/ })).toBeChecked()
    expect(within(panel).getByRole('radio', { name: /^Story/ })).toHaveFocus()
    expect(within(panel).getByRole('img', { name: /^Story: Ace through banana, with frostbyte and / })).toBeInTheDocument()
    await user.click(within(panel).getByRole('button', { name: 'Download story' }))
    expect(await screen.findByText('Sample content: no file to download.')).toBeInTheDocument()

    expect(within(panel).getByRole('link', { name: 'Link TikTok' })).toHaveAttribute('href', '/settings/sharing')
    await user.click(within(panel).getByRole('button', { name: 'Post to YouTube' }))
    expect(await within(panel).findByText('Uploading', undefined, T)).toBeInTheDocument()
    expect(within(panel).getByRole('button', { name: 'Posting' })).toBeDisabled()

    // Escape closes the panel, not the play, and gives the focus back to Share.
    await user.keyboard('{Escape}')
    expect(within(viewer).queryByRole('dialog', { name: 'Share' })).not.toBeInTheDocument()
    expect(share).toHaveFocus()
    expect(screen.getByRole('dialog', { name: 'Ace through banana' })).toBeInTheDocument()

    // The panel opens on the format used last.
    await user.click(share)
    expect(within(within(viewer).getByRole('dialog', { name: 'Share' })).getByRole('radio', { name: /^Story/ })).toBeChecked()
  })

  it('shows a visitor a public play, with sign in behind everything that needs an account', async () => {
    const { user, location } = renderApp('/p/p6')
    expect(await screen.findByRole('heading', { name: 'Ace through banana', level: 1 }, T)).toBeInTheDocument()
    await waitFor(() => expect(document.title).toBe('Ace through banana – LENQJ'))
    expect(screen.getByText('48K views')).toBeInTheDocument()
    expect(screen.getByText('Posted 2 days ago')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /^\+rep .*, sign in to give yours$/ })).toHaveAttribute('href', '/sign-in?next=%2Fp%2Fp6')
    expect(screen.getByRole('link', { name: 'Sign in to comment' })).toHaveAttribute('href', '/sign-in?next=%2Fp%2Fp6')
    expect(screen.getByRole('heading', { name: '2 comments' })).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Your demos have plays like this.' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Play' }))
    expect(screen.getByRole('button', { name: 'Pause' })).toBeInTheDocument()

    const more = screen.getByRole('region', { name: 'More from frostbyte' })
    expect(within(more).getAllByRole('link')).toHaveLength(5)
    await user.click(within(more).getByRole('link', { name: /AWP 3K from window/ }))
    expect(location().pathname).toBe('/p/m2')
    expect(await screen.findByRole('heading', { name: 'AWP 3K from window', level: 1 }, T)).toBeInTheDocument()
  })

  it('shows the owner their own play without Follow or sign in', async () => {
    renderApp('/p/mt-vtg', { signedIn: true })
    expect(await screen.findByRole('heading', { name: 'Inferno 13–7 montage', level: 1 }, T)).toBeInTheDocument()
    expect(screen.getByText('7 plays')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Follow/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /Sign in/ })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Copy link' })).toBeInTheDocument()
  })

  it('says nothing is here for a play that isn’t public', async () => {
    renderApp('/p/p1')
    expect(await screen.findByRole('heading', { name: 'Nothing here.', level: 1 }, T)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Go home' })).toHaveAttribute('href', '/')
    await waitFor(() => expect(document.title).toBe('Not found – LENQJ'))
  })
})
