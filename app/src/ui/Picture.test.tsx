import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Avatar, Picture } from './Picture'

describe('a picture that does not load', () => {
  it('leaves its ground and its words, not the browser’s broken mark', () => {
    const { container, rerender } = render(<Picture picture={{ src: '/gone.jpg', alt: 'Banana on Inferno' }} />)
    fireEvent.error(screen.getByRole('img', { name: 'Banana on Inferno' }))
    expect(container.querySelector('img')).toBeNull()
    expect(screen.getByRole('img', { name: 'Banana on Inferno' })).toBeInTheDocument()

    // Another picture in its place gets its own chance.
    rerender(<Picture picture={{ src: '/there.jpg', alt: 'Banana on Inferno' }} />)
    expect(container.querySelector('img')).toHaveAttribute('src', '/there.jpg')
  })

  it('leaves a player’s initial', () => {
    const { container } = render(<Avatar name="frostbyte" picture={{ src: '/gone.jpg' }} />)
    const image = container.querySelector('img')
    if (!image) throw new Error('No portrait.')
    fireEvent.error(image)
    expect(container).toHaveTextContent('F')
  })
})
