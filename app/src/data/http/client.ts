import { Refused } from '../refused'
import type { WireRefusal } from './wire'

/** Long enough for a slow connection; past it, nobody is going to answer. */
const PATIENCE_MS = 20_000

interface Asked {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
  /** Sent as JSON; a Blob goes as it is. */
  body?: unknown
  signal?: AbortSignal
  patienceMs?: number
}

/**
 * Asks the server and answers with what it said. Whatever goes wrong comes back as a `Refused` with a
 * reason, so screens never deal with status codes. The one exception is a request the site itself gave
 * up on through `signal`: that rejects the way fetch does.
 */
export class Client {
  readonly #onSignedOut: () => void
  readonly #thisMoment = new Map<string, Promise<unknown>>()

  /** `onSignedOut` runs when the server no longer knows the player: their session ended somewhere else. */
  constructor(onSignedOut: () => void) {
    this.#onSignedOut = onSignedOut
  }

  /** Screens that load the same thing at the same moment, because it just changed, share one answer. */
  get<T>(path: string): Promise<T> {
    const asked = this.#thisMoment.get(path)
    if (asked) return asked as Promise<T>
    const answer = this.ask<T>(path)
    this.#thisMoment.set(path, answer)
    // A moment later it may have changed again: that asks anew.
    queueMicrotask(() => this.#thisMoment.delete(path))
    return answer
  }

  /** Like get, but undefined when there is no such thing, or none yet (the server says null). */
  async find<T>(path: string): Promise<T | undefined> {
    try {
      return (await this.get<T | null>(path)) ?? undefined
    } catch (error) {
      if (error instanceof Refused && error.reason === 'not-found') return undefined
      throw error
    }
  }

  async ask<T>(path: string, { method = 'GET', body, signal, patienceMs = PATIENCE_MS }: Asked = {}): Promise<T> {
    const patience = AbortSignal.timeout(patienceMs)
    const init: RequestInit = { method, credentials: 'same-origin', signal: signal ? AbortSignal.any([signal, patience]) : patience }
    if (body instanceof Blob) init.body = body
    else if (body !== undefined) {
      init.body = JSON.stringify(body)
      init.headers = { 'Content-Type': 'application/json' }
    }

    let response: Response
    let answer: string
    try {
      response = await fetch(path, init)
      answer = await response.text()
    } catch (error) {
      if (signal?.aborted) throw error
      throw new Refused('unreachable')
    }

    const said = parse(answer)
    if (response.ok && (answer === '' || said !== undefined)) return said as T
    const refused = refusal(response, said)
    if (refused.reason === 'sign-in') this.#onSignedOut()
    throw refused
  }
}

function parse(answer: string): unknown {
  try {
    return JSON.parse(answer) as unknown
  } catch {
    return undefined
  }
}

function refusal(response: Response, said: unknown): Refused {
  const error = (said as Partial<WireRefusal> | null | undefined)?.error
  if (typeof error?.code === 'string') {
    const { code, ...details } = error
    return new Refused(code, details)
  }
  // Not our server's words. Whatever stands in front of it answered instead, because it is not there.
  return new Refused(response.ok || response.status >= 500 ? 'unreachable' : 'broken')
}
