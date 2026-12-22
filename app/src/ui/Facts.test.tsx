import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Facts } from './Facts'
import { LowerThird } from './LowerThird'

describe('facts', () => {
  it('gives each fact a place of its own, with nothing drawn between them', () => {
    const { container } = render(<Facts facts={['Inferno 13–7', ['27', 'kills'], 'Round 17']} />)
    const drawn = [...container.querySelectorAll('span > span:not(.visually-hidden)')].map((fact) => fact.textContent)
    expect(drawn).toEqual(['Inferno 13–7', '27 kills', 'Round 17'])
    expect(screen.getByText('27').tagName).toBe('STRONG')
  })

  it('reads as a list to someone who only hears it', () => {
    const { container } = render(<Facts facts={['Inferno 13–7', ['27', 'kills']]} />)
    expect(container).toHaveTextContent('Inferno 13–7, 27 kills')
  })

  it('stands in cells on the band, and leaves no empty strip without any', () => {
    const { container, rerender } = render(<LowerThird name="frostbyte" title="Ace" facts={['Round 17', 'AK-47']} />)
    expect(screen.getByText('Round 17')).not.toBe(screen.getByText('AK-47'))
    expect(container).toHaveTextContent('Round 17, AK-47')
    rerender(<LowerThird name="frostbyte" title="Ace" />)
    expect(container).toHaveTextContent(/^Ffrostbyte\s?Ace$/)
  })
})
