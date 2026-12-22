import { act, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ComponentProps } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { DataProvider } from '../data/DataProvider'
import { createSampleAdapter } from '../data/sample/sampleAdapter'
import { VideoStage } from './VideoStage'

const FILES = { wide: '/media/a/wide.mp4', tall: '/media/a/tall.mp4' }

function show(props: Partial<ComponentProps<typeof VideoStage>> = {}) {
  const adapter = createSampleAdapter({ paused: true, storage: null })
  const counted = vi.spyOn(adapter, 'countView')
  render(
    <DataProvider adapter={adapter}>
      <VideoStage video={FILES} picture={{ src: '/media/a/poster.jpg' }} durationSec={21} band={{ name: 'lenqj', title: 'Ace', facts: ['Inferno'] }} {...props} />
    </DataProvider>,
  )
  const film = document.querySelector('video')
  return { user: userEvent.setup(), counted, film }
}

/** The film gets to a place on its own, as it does while it runs. */
function reach(film: HTMLVideoElement | null, seconds: number) {
  if (!film) throw new Error('There is no film.')
  film.currentTime = seconds
  act(() => void film.dispatchEvent(new Event('timeupdate')))
}

function onAPhone() {
  vi.spyOn(window, 'matchMedia').mockImplementation(
    (query) => ({ matches: query.includes('max-width'), media: query, addEventListener: () => {}, removeEventListener: () => {} }) as unknown as MediaQueryList,
  )
}

describe('a video', () => {
  it('waits for a press, runs, and stops at the next one', async () => {
    const { user, film } = show()
    expect(film?.paused).toBe(true)
    expect(screen.getByText('0:21')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Play' }))
    expect(film?.paused).toBe(false)
    reach(film, 5)
    expect(screen.getByText('0:05 / 0:21')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Pause' }))
    expect(film?.paused).toBe(true)
  })

  it('moves along its line with the arrows, and only the video moves', () => {
    const above = vi.fn()
    document.addEventListener('keydown', above)
    const { film } = show({ autoPlay: true })
    reach(film, 5)
    const line = screen.getByRole('slider', { name: 'Place in the video' })
    fireEvent.keyDown(line, { key: 'ArrowRight' })
    expect(film?.currentTime).toBe(7)
    fireEvent.keyDown(line, { key: 'ArrowLeft' })
    fireEvent.keyDown(line, { key: 'ArrowLeft' })
    fireEvent.keyDown(line, { key: 'ArrowLeft' })
    fireEvent.keyDown(line, { key: 'ArrowLeft' })
    expect(film?.currentTime).toBe(0)
    expect(above).not.toHaveBeenCalled()
    document.removeEventListener('keydown', above)
  })

  it('remembers the sound from one video to the next', async () => {
    const { user, film } = show()
    expect(film?.muted).toBe(false)
    await user.click(screen.getByRole('button', { name: 'Turn the sound off' }))
    expect(film?.muted).toBe(true)
    show()
    expect([...document.querySelectorAll('video')].at(-1)?.muted).toBe(true)
  })

  it('says when the file did not load, and tries again', async () => {
    const { user, film } = show({ autoPlay: true })
    const load = vi.spyOn(film as HTMLVideoElement, 'load')
    fireEvent.error(film as HTMLVideoElement)
    expect(screen.getByRole('alert')).toHaveTextContent('This video didn’t load.')
    expect(screen.queryByRole('slider')).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Try again' }))
    expect(load).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('counts a view the first time a public one runs, and nothing for anyone’s own', async () => {
    const { user, counted } = show({ viewOf: 'a' })
    expect(counted).not.toHaveBeenCalled()
    await user.click(screen.getByRole('button', { name: 'Play' }))
    await user.click(screen.getByRole('button', { name: 'Pause' }))
    await user.click(screen.getByRole('button', { name: 'Play' }))
    expect(counted.mock.calls).toEqual([['a']])
  })

  it('takes the tall file on a phone, and whichever there is otherwise', () => {
    onAPhone()
    expect(show().film?.src).toContain('/media/a/tall.mp4')
    expect(show({ video: { wide: '/media/b/wide.mp4' } }) && [...document.querySelectorAll('video')].at(-1)?.src).toContain('/media/b/wide.mp4')
  })

  it('lets a still stand in for sample content, for as long as the video would run', () => {
    vi.useFakeTimers()
    try {
      const { film } = show({ video: undefined, autoPlay: true, durationSec: 2 })
      expect(film).toBeNull()
      expect(screen.getByRole('button', { name: 'Pause' })).toBeInTheDocument()
      act(() => void vi.advanceTimersByTime(2100))
      expect(screen.getByRole('button', { name: 'Play' })).toBeInTheDocument()
    } finally {
      vi.useRealTimers()
    }
  })
})
