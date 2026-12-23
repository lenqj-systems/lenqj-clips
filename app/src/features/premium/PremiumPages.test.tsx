import { screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderApp } from '../../test/renderApp'

const T = { timeout: 5000 }

describe('premium', () => {
  it('shows a visitor the plans and sends them to sign in for Premium', async () => {
    renderApp('/premium')
    expect(await screen.findByRole('heading', { name: 'Premium', level: 1 }, T)).toBeInTheDocument()
    await waitFor(() => expect(document.title).toBe('Premium – LENQJ'))
    const table = screen.getByRole('table', { name: 'Free and Premium' })
    expect(within(table).getAllByRole('rowheader').map((cell) => cell.textContent)).toEqual([
      'Studio videos',
      'Quality',
      'Intro and outro',
      'Lenqj mark',
      'Demo processing',
      'Plays you haven’t posted',
    ])
    expect(within(table).getByRole('link', { name: 'Get Premium' })).toHaveAttribute('href', '/sign-in?next=%2Fpremium')
    expect(screen.queryByText('Your plan')).not.toBeInTheDocument()
    expect(screen.getByText('Sample prices.')).toBeInTheDocument()
  })

  it('switches to yearly and gets Premium', async () => {
    const { user, adapter } = renderApp('/premium', { signedIn: true })
    const billing = await screen.findByRole('radiogroup', { name: 'Billing' }, T)
    expect(screen.getByText('Your plan')).toBeInTheDocument()
    expect(screen.getByText('€4.99')).toBeInTheDocument()
    await user.click(within(billing).getByRole('radio', { name: /^Yearly/ }))
    expect(screen.getByText('€49.99')).toBeInTheDocument()
    expect(screen.getByText('€4.17 a month')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Get Premium' }))
    expect(await screen.findByRole('heading', { name: 'You’re Premium.' }, T)).toBeInTheDocument()
    expect(screen.getByText('30 Studio videos a month')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Open Studio' })).toHaveAttribute('href', '/studio')
    expect(screen.getByRole('link', { name: 'Set your intro' })).toHaveAttribute('href', '/settings/plan')
    expect(await adapter.plan.getPlan()).toMatchObject({ tier: 'premium', billing: 'year' })
  })

  it('manages Premium: yearly next, cancel with a confirm step, keep it, receipts', async () => {
    const { user, adapter } = renderApp('/settings/plan', { signedIn: true })
    await adapter.plan.checkout('month')
    const card = await screen.findByRole('region', { name: 'Premium' }, T)
    expect(within(card).getByText('€4.99 a month')).toBeInTheDocument()
    expect(within(card).getByText(/^Next payment on /)).toBeInTheDocument()
    expect(within(card).getByText('Card ending 4242')).toBeInTheDocument()
    expect(within(card).getByText('1 of 30 this month')).toBeInTheDocument()

    await user.click(within(card).getByRole('button', { name: 'Switch to yearly and save €9.89' }))
    expect(await within(card).findByText(/^Yearly from .*: €49\.99 a year\.$/, undefined, T)).toBeInTheDocument()
    await user.click(within(card).getByRole('button', { name: 'Stay on monthly' }))
    expect(await within(card).findByText(/^Next payment on /, undefined, T)).toBeInTheDocument()

    await user.click(within(card).getByRole('button', { name: 'Cancel Premium' }))
    const confirm = within(card).getByRole('group', { name: 'Cancel Premium' })
    expect(within(confirm).getByText(/Then you’re on Free: 3 videos a month and the Lenqj mark\.$/)).toBeInTheDocument()
    await user.click(within(confirm).getByRole('button', { name: 'Keep it' }))
    expect(within(card).queryByRole('group', { name: 'Cancel Premium' })).not.toBeInTheDocument()

    await user.click(within(card).getByRole('button', { name: 'Cancel Premium' }))
    await user.click(within(card).getByRole('button', { name: 'Cancel Premium' }))
    expect(await within(card).findByText('Ending', undefined, T)).toBeInTheDocument()
    expect(within(card).getByText(/^Ends on .*\. Then you’re on Free\.$/)).toBeInTheDocument()
    await user.click(within(card).getByRole('button', { name: 'Keep Premium' }))
    expect(await within(card).findByText('Active', undefined, T)).toBeInTheDocument()

    const receipts = screen.getByRole('region', { name: 'Receipts' })
    const [pdf] = within(receipts).getAllByRole('button', { name: /^PDF, receipt for / })
    if (!pdf) throw new Error('No receipt.')
    await user.click(pdf)
    expect(await within(receipts).findByRole('button', { name: /^Downloaded, receipt for / }, T)).toBeInTheDocument()
  })

  it('sets what the intro and outro show', async () => {
    const { user, adapter } = renderApp('/settings/plan', { signedIn: true })
    await adapter.plan.checkout('month')
    const section = await screen.findByRole('region', { name: 'Your intro and outro' }, T)
    expect(within(section).getByRole('img', { name: /^Your intro, frostbyte, Late Round, [0-9.]+ rating$/ })).toBeInTheDocument()
    await user.click(within(section).getByRole('switch', { name: /^Team/ }))
    expect(await within(section).findByRole('img', { name: /^Your intro, frostbyte, [0-9.]+ rating$/ }, T)).toBeInTheDocument()
    expect(within(section).getByRole('status')).toHaveTextContent('Saved. Your next videos use it.')

    await user.click(within(section).getByRole('radio', { name: 'Outro' }))
    expect(within(section).getByRole('img', { name: new RegExp(`^Your outro, frostbyte, ${window.location.host}/frostbyte, won `) })).toBeInTheDocument()
    expect(within(section).getByRole('switch', { name: /^Score/ })).toBeChecked()
    expect((await adapter.plan.getPlan()).brand.team).toBe(false)
  })

  it('shows a Free player their videos and Premium', async () => {
    renderApp('/settings/plan', { signedIn: true })
    expect(await screen.findByRole('heading', { name: 'Your plan', level: 1 }, T)).toBeInTheDocument()
    expect(screen.getByText('1 of 3 this month')).toBeInTheDocument()
    expect(screen.getByText(/^New videos on 1.January\.$/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Get Premium' })).toHaveAttribute('href', '/premium')
    const adds = screen.getByRole('region', { name: 'With Premium' })
    expect(within(adds).getByRole('img', { name: /^A Premium video with your intro, frostbyte, / })).toBeInTheDocument()
    expect(within(adds).getByText('30 Studio videos a month')).toBeInTheDocument()
  })
})
