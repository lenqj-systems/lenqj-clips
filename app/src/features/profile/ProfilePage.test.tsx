import { act, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderApp } from '../../test/renderApp'

const findHeading = (name: string | RegExp) => screen.findByRole('heading', { name, level: 1 }, { timeout: 5000 })

describe('A player’s public page', () => {
  it('shows what they posted and the stats they show, at their handle in any case', async () => {
    renderApp('/FrostByte')
    await findHeading('frostbyte')
    const stats = screen.getByRole('region', { name: /^Stats/ })
    expect(within(stats).getByText('21 matches')).toBeInTheDocument()
    expect(within(stats).getByText('Rating')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /^Plays \d+$/ })).toBeInTheDocument()
  })

  it('shows a visitor the stats and keeps trust back, as the player starts out', async () => {
    renderApp('/frostbyte')
    await findHeading('frostbyte')
    expect(within(screen.getByRole('region', { name: /^Stats/ })).getByText('Rating')).toBeInTheDocument()
    expect(screen.queryByText('Trust')).not.toBeInTheDocument()
  })

  it('shows the player their page as they chose on /settings/sharing, as soon as they change it', async () => {
    const { adapter } = renderApp('/frostbyte', { signedIn: true })
    await findHeading('frostbyte')
    const stats = () => screen.queryByRole('region', { name: /^Stats/ })
    await waitFor(() => expect(stats()).toBeInTheDocument())
    expect(screen.queryByText('Trust')).not.toBeInTheDocument()

    await act(() => adapter.sharing.setPageShows('trust', true))
    await waitFor(() => expect(screen.getByText('Trust')).toBeInTheDocument())
    expect(screen.getByText('Good')).toBeInTheDocument()
    expect(screen.getByText('Our estimate')).toBeInTheDocument()

    await act(() => adapter.sharing.setPageShows('stats', false))
    await waitFor(() => expect(screen.queryByText('Rating')).not.toBeInTheDocument())
    expect(screen.queryByText('21 matches')).not.toBeInTheDocument()
    expect(screen.getByText('Trust')).toBeInTheDocument()

    await act(() => adapter.sharing.setPageShows('trust', false))
    await waitFor(() => expect(stats()).not.toBeInTheDocument())
    expect(screen.getByRole('heading', { name: /^Plays \d+$/ })).toBeInTheDocument()
  })

  it('says nothing is there for an unknown handle or a page’s own path', async () => {
    const first = renderApp('/nobody')
    await findHeading('Nothing here.')
    first.unmount()
    renderApp('/settings')
    await findHeading('Nothing here.')
  })

  it('is “Your page” in the account menu', async () => {
    const { user, location } = renderApp('/community', { signedIn: true })
    await findHeading('Community')
    await user.click(screen.getByRole('button', { name: 'frostbyte, account' }))
    await user.click(screen.getByRole('menuitem', { name: 'Your page' }))
    expect(location().pathname).toBe('/frostbyte')
    await findHeading('frostbyte')
    // Their own page: no Follow on themselves.
    expect(screen.queryByRole('button', { name: /^Follow/ })).not.toBeInTheDocument()
  })
})
