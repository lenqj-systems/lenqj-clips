import { screen } from '@testing-library/react'
import { it } from 'vitest'
import { renderApp } from '../../test/renderApp'

it('debug', { timeout: 15000 }, async () => {
  const { user, adapter } = renderApp('/studio/edits/redline', { signedIn: true, paused: false, tickMs: 40 })
  const button = await screen.findByRole('button', { name: /Make this edit|plays? short/ }, { timeout: 5000 })
  console.log('BUTTON', button.textContent, button.hasAttribute('disabled'))
  await user.click(button)
  for (let i = 0; i < 12; i++) {
    await new Promise((r) => setTimeout(r, 250))
    const v = await adapter.studio.getVideo({ kind: 'edit', editId: 'redline' })
    const aside = document.querySelector('aside')
    console.log(i, JSON.stringify(v?.job), Boolean(v?.made), (aside?.textContent ?? '').slice(-120))
  }
})
