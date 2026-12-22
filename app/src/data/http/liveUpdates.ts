import type { Topic } from '../adapter'

/** A page in the background keeps listening this long, so a quick look at another tab costs nothing. */
const LINGER_MS = 60_000
/** The browser comes back by itself after a break; these are for when it has given up. */
const RETRY_MS = [2_000, 5_000, 15_000, 30_000, 60_000] as const

interface Told {
  /** These topics changed. */
  changed: (topics: readonly Topic[]) => void
  /** The line was down for a while: anything may have changed. */
  missed: () => void
}

/** The open line on which the server names what changed. It is there only while a player is signed in. */
export class LiveUpdates {
  readonly #url: string
  readonly #told: Told
  #source: EventSource | undefined
  #on = false
  #opened = false
  #tries = 0
  #timer: number | undefined

  constructor(url: string, told: Told) {
    this.#url = url
    this.#told = told
  }

  start(): void {
    if (this.#on) return
    this.#on = true
    this.#opened = false
    document.addEventListener('visibilitychange', this.#onVisibility)
    if (!document.hidden) this.#open()
  }

  stop(): void {
    this.#on = false
    document.removeEventListener('visibilitychange', this.#onVisibility)
    this.#close()
  }

  #open(): void {
    window.clearTimeout(this.#timer)
    if (this.#source) return
    const source = new EventSource(this.#url)
    this.#source = source
    source.onopen = () => {
      this.#tries = 0
      if (this.#opened) this.#told.missed()
      this.#opened = true
    }
    source.onmessage = (event: MessageEvent<string>) => this.#told.changed(JSON.parse(event.data) as Topic[])
    source.onerror = () => {
      if (source.readyState !== EventSource.CLOSED) return
      this.#close()
      this.#later(() => this.#open(), RETRY_MS[Math.min(this.#tries, RETRY_MS.length - 1)] ?? 0)
      this.#tries += 1
    }
  }

  #close(): void {
    window.clearTimeout(this.#timer)
    this.#source?.close()
    this.#source = undefined
  }

  #later(run: () => void, ms: number): void {
    window.clearTimeout(this.#timer)
    this.#timer = window.setTimeout(run, ms)
  }

  readonly #onVisibility = () => {
    if (document.hidden) this.#later(() => this.#close(), LINGER_MS)
    else this.#open()
  }
}
