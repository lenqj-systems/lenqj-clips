import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { Button } from './Button'
import { Menu } from './Menu'

function renderMenu() {
  const onSelect = vi.fn()
  render(
    <>
      <Menu
        label="Download"
        align="end"
        items={[
          { id: 'wide', label: '16:9', detail: 'YouTube', onSelect: () => onSelect('wide') },
          { id: 'tall', label: '9:16', detail: 'TikTok, Shorts, Reels', onSelect: () => onSelect('tall') },
          { id: 'both', label: 'Both', onSelect: () => onSelect('both') },
        ]}
        trigger={(props) => <Button {...props}>Download</Button>}
      />
      <button type="button">Elsewhere</button>
    </>,
  )
  return { onSelect, user: userEvent.setup(), trigger: screen.getByRole('button', { name: 'Download' }) }
}

describe('Menu', () => {
  it('opens under its button with the first choice focused', async () => {
    const { user, trigger } = renderMenu()
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
    await user.click(trigger)
    expect(trigger).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByRole('menu', { name: 'Download' })).toBeInTheDocument()
    expect(screen.getByRole('menuitem', { name: /16:9/ })).toHaveFocus()
  })

  it('moves between choices with the arrow keys, Home and End', async () => {
    const { user, trigger } = renderMenu()
    await user.click(trigger)
    await user.keyboard('{ArrowDown}')
    expect(screen.getByRole('menuitem', { name: /9:16/ })).toHaveFocus()
    await user.keyboard('{End}')
    expect(screen.getByRole('menuitem', { name: 'Both' })).toHaveFocus()
    await user.keyboard('{ArrowDown}')
    expect(screen.getByRole('menuitem', { name: /16:9/ })).toHaveFocus()
    await user.keyboard('{ArrowUp}')
    expect(screen.getByRole('menuitem', { name: 'Both' })).toHaveFocus()
    await user.keyboard('{Home}')
    expect(screen.getByRole('menuitem', { name: /16:9/ })).toHaveFocus()
  })

  it('closes on Escape and gives the focus back to its button', async () => {
    const { user, trigger } = renderMenu()
    await user.click(trigger)
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()
    expect(trigger).toHaveFocus()
  })

  it('runs a choice and closes', async () => {
    const { user, trigger, onSelect } = renderMenu()
    await user.click(trigger)
    await user.click(screen.getByRole('menuitem', { name: /9:16/ }))
    expect(onSelect).toHaveBeenCalledWith('tall')
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()
    expect(trigger).toHaveFocus()
  })

  it('closes when the player presses somewhere else or tabs away', async () => {
    const { user, trigger } = renderMenu()
    await user.click(trigger)
    await user.click(screen.getByRole('button', { name: 'Elsewhere' }))
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()

    await user.click(trigger)
    await user.tab()
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()
  })

  it('opens from the keyboard with ArrowDown', async () => {
    const { user, trigger } = renderMenu()
    trigger.focus()
    await user.keyboard('{ArrowDown}')
    expect(screen.getByRole('menuitem', { name: /16:9/ })).toHaveFocus()
  })
})
