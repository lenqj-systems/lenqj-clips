import { screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { sampleOptionsFrom } from '../../data/sample/sampleAdapter'
import { renderApp } from '../../test/renderApp'

const T = { timeout: 5000 }
const HISTORY = 'AJ7K-QM4ZT-9WXB'
const MATCH = 'CSGO-Rt4Wq-8nZp2-K7mXc-Lb3Vd-9hJsF'
const EXPIRED = 'CSGO-8kL2P-vQ9xa-T3mRw-Yp7Zc-H4nBd'

/** The sample set up as the page at `address` would set it up (?connect=). Checking a code takes 60 ms. */
const open = (address = '/connect') =>
  renderApp(address, { ...sampleOptionsFrom(new URL(address, 'https://site.invalid').search), paused: true, signedIn: true, tickMs: 60 })

describe('connect', () => {
  it('shows Steam linked with its newest match, then unlinks it and links it again', async () => {
    const { user } = open()
    const steam = await screen.findByRole('region', { name: 'Steam' }, T)
    await waitFor(() => expect(document.title).toBe('Link your matches · LENQJ'))
    expect(within(steam).getByText('Linked')).toBeInTheDocument()
    expect(within(steam).getByText(/^Latest:/)).toHaveTextContent('Latest: Mirage 13–11')
    expect(within(steam).getByRole('link', { name: 'My plays' })).toHaveAttribute('href', '/plays')

    const messages = within(steam).getByRole('switch', { name: 'Message me on Steam when plays are ready' })
    expect(messages).toBeChecked()
    await user.click(messages)
    expect(messages).not.toBeChecked()

    await user.click(within(steam).getByRole('button', { name: 'Unlink Steam' }))
    expect(await within(steam).findByText('Not linked', undefined, T)).toBeInTheDocument()
    expect(steam).toHaveFocus()

    // An empty try names both codes and puts the focus on the first.
    await user.click(within(steam).getByRole('button', { name: 'Link Steam' }))
    expect(within(steam).getByText('Paste your match history code.')).toBeInTheDocument()
    expect(within(steam).getByText('Paste the code of your newest match.')).toBeInTheDocument()
    expect(within(steam).getByRole('textbox', { name: 'Match history code' })).toHaveFocus()

    await user.type(within(steam).getByRole('textbox', { name: 'Match history code' }), HISTORY)
    await user.type(within(steam).getByRole('textbox', { name: 'Newest match code' }), MATCH)
    await user.click(within(steam).getByRole('button', { name: 'Link Steam' }))
    expect(within(steam).getByRole('status')).toHaveTextContent('Checking')
    expect(await within(steam).findByText('Linked', undefined, T)).toBeInTheDocument()
    expect(steam).toHaveFocus()
  })

  it('puts the server’s no under the code it turned down', async () => {
    const { user } = open('/connect?connect=off')
    const steam = await screen.findByRole('region', { name: 'Steam' }, T)
    await user.type(within(steam).getByRole('textbox', { name: 'Match history code' }), HISTORY)
    await user.type(within(steam).getByRole('textbox', { name: 'Newest match code' }), EXPIRED)
    await user.click(within(steam).getByRole('button', { name: 'Link Steam' }))
    expect(await within(steam).findByText('This code stopped working. Paste the code of your newest match.', undefined, T)).toBeInTheDocument()
    const match = within(steam).getByRole('textbox', { name: 'Newest match code' })
    expect(match).toHaveFocus()
    expect(match).toHaveAttribute('aria-invalid', 'true')
    expect(within(steam).getByText('Not linked')).toBeInTheDocument()
  })

  it('asks for a new match code when the saved one stopped working', async () => {
    const { user } = open('/connect?connect=needs-code')
    const steam = await screen.findByRole('region', { name: 'Steam' }, T)
    expect(within(steam).getByText('Needs a new code')).toBeInTheDocument()
    expect(within(steam).getByText('This code stopped working. Paste the code of your newest match.')).toBeInTheDocument()
    expect(within(steam).getByRole('textbox', { name: 'Match history code' })).toHaveValue(HISTORY)

    const match = within(steam).getByRole('textbox', { name: 'Newest match code' })
    await user.click(within(steam).getByRole('button', { name: 'Save the new code' }))
    expect(match).toHaveFocus()
    await user.clear(match)
    await user.type(match, MATCH)
    expect(within(steam).queryByText(/stopped working/)).not.toBeInTheDocument()
    await user.click(within(steam).getByRole('button', { name: 'Save the new code' }))
    expect(await within(steam).findByText('Linked', undefined, T)).toBeInTheDocument()
  })

  it('changes the codes and goes back with Cancel', async () => {
    const { user } = open()
    const steam = await screen.findByRole('region', { name: 'Steam' }, T)
    await user.click(within(steam).getByRole('button', { name: 'Change codes' }))
    expect(within(steam).getByRole('textbox', { name: 'Match history code' })).toHaveFocus()
    expect(within(steam).getByRole('textbox', { name: 'Newest match code' })).toHaveValue(MATCH)
    expect(within(steam).getByText('Linked')).toBeInTheDocument()
    await user.click(within(steam).getByRole('button', { name: 'Cancel' }))
    expect(within(steam).getByRole('button', { name: 'Change codes' })).toBeInTheDocument()
    expect(steam).toHaveFocus()
  })

  it('removes the FACEIT extension and adds it again', async () => {
    const { user } = open()
    const faceit = await screen.findByRole('region', { name: 'FACEIT' }, T)
    expect(within(faceit).getByText('Added')).toBeInTheDocument()
    await user.click(within(faceit).getByRole('button', { name: 'Remove the extension' }))
    expect(await within(faceit).findByText('Not added', undefined, T)).toBeInTheDocument()
    expect(faceit).toHaveFocus()
    await user.click(within(faceit).getByRole('button', { name: 'Add the extension' }))
    expect(await within(faceit).findByText('Added', undefined, T)).toBeInTheDocument()
  })
})
