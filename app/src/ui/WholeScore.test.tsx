import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { WholeScore } from './WholeScore'

const shown = (title: string) => {
  const { container } = render(<WholeScore>{title}</WholeScore>)
  return { text: container.textContent, whole: [...container.querySelectorAll('.keep')].map((part) => part.textContent) }
}

describe('a title with a score in it', () => {
  it('reads the same and keeps the score in one piece', () => {
    expect(shown('Inferno 13–7 team montage')).toEqual({ text: 'Inferno 13–7 team montage', whole: ['13–7'] })
    expect(shown('Mirage 13–11')).toEqual({ text: 'Mirage 13–11', whole: ['13–11'] })
  })

  it('is left as it is without one', () => {
    expect(shown('Ace with the AK-47')).toEqual({ text: 'Ace with the AK-47', whole: [] })
  })
})
