import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

afterEach(() => {
  cleanup()
  window.localStorage.clear()
})

// jsdom has no layout: media queries never match (the computer layout), and dialogs need a stand-in.
if (!window.matchMedia) {
  window.matchMedia = (query: string) =>
    ({
      matches: false,
      media: query,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    }) as MediaQueryList
}

if (!HTMLDialogElement.prototype.showModal) {
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    this.setAttribute('open', '')
  }
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
    this.removeAttribute('open')
    this.dispatchEvent(new Event('close'))
  }
}

// jsdom does not scroll; its own scrollTo only logs that it is missing.
window.scrollTo = () => {}
Element.prototype.scrollIntoView ??= function scrollIntoView() {}

// Nor does it play videos: play and pause only say that they happened.
const running = new WeakSet<HTMLMediaElement>()
Object.defineProperty(HTMLMediaElement.prototype, 'paused', {
  configurable: true,
  get(this: HTMLMediaElement) {
    return !running.has(this)
  },
})
HTMLMediaElement.prototype.load = function load() {}
HTMLMediaElement.prototype.play = function play(this: HTMLMediaElement) {
  running.add(this)
  this.dispatchEvent(new Event('play'))
  this.dispatchEvent(new Event('playing'))
  return Promise.resolve()
}
HTMLMediaElement.prototype.pause = function pause(this: HTMLMediaElement) {
  if (!running.delete(this)) return
  this.dispatchEvent(new Event('pause'))
}
