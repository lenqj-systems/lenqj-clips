import { screen, within } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { renderApp } from '../test/renderApp'

vi.mock('../features/community/CommunityPage', () => ({
  default: () => {
    throw new Error('Failed to fetch dynamically imported module')
  },
}))

it('says so when a page breaks, and leaves the way to the others', async () => {
  // React and the router both tell the console about it, which is right, but not here.
  vi.spyOn(console, 'error').mockImplementation(() => {})
  const { user } = renderApp('/community', { signedIn: true })
  expect(await screen.findByRole('heading', { name: 'This page didn’t load.' }, { timeout: 5000 })).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Reload' })).toBeInTheDocument()
  expect(document.title).toBe('Didn’t load – LENQJ')

  await user.click(within(screen.getByRole('navigation', { name: 'Main' })).getByRole('link', { name: /My plays/ }))
  expect(await screen.findByRole('heading', { name: 'My plays', level: 1 }, { timeout: 5000 })).toBeInTheDocument()
  expect(document.title).toBe('My plays – LENQJ')
})
