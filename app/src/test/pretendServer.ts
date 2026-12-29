import { vi } from 'vitest'
import type { Topic } from '../data/adapter'
import type { RefusalCode } from '../data/http/wire'

export interface Asked {
  /** "GET /api/library" */
  route: string
  query: URLSearchParams
  body: unknown
}

type Answer = unknown | ((asked: Asked) => unknown)

/** What the server says instead of an answer. */
export class No {
  readonly status: number
  readonly code: RefusalCode
  readonly details: Readonly<Record<string, unknown>>

  constructor(status: number, code: RefusalCode, details: Readonly<Record<string, unknown>> = {}) {
    this.status = status
    this.code = code
    this.details = details
  }
}

/** The connection breaks before an answer comes. */
export const GONE = Symbol('gone')

/**
 * The server, for tests of the site that talks to it: each route answers with a value, or with what a
 * function makes of the request. It remembers what was asked, and can say what changed.
 */
export class PretendServer {
  readonly asked: Asked[] = []
  readonly #routes = new Map<string, Answer>()
  readonly #lines = new Set<PretendLine>()

  constructor(routes: Readonly<Record<string, Answer>> = {}) {
    for (const [route, answer] of Object.entries(routes)) this.on(route, answer)
    vi.stubGlobal('fetch', (path: string, init: RequestInit = {}) => this.#answer(path, init))
    const lines = this.#lines
    vi.stubGlobal(
      'EventSource',
      class extends PretendLine {
        constructor() {
          super(() => lines.delete(this))
          lines.add(this)
        }
      },
    )
  }

  on(route: string, answer: Answer): this {
    this.#routes.set(route, answer)
    return this
  }

  /** How many times a route was asked. */
  times(route: string): number {
    return this.asked.filter((one) => one.route === route).length
  }

  /** What a route was sent the last time it was asked, once it was: a press sends its request a moment later. */
  sent(route: string): Promise<unknown> {
    return vi.waitFor(() => {
      const last = this.asked.findLast((one) => one.route === route)
      if (!last) throw new Error(`${route} was never asked`)
      return last.body
    })
  }

  get listeners(): number {
    return this.#lines.size
  }

  /** Something changed on the server. */
  tell(...topics: Topic[]): void {
    for (const line of this.#lines) line.onmessage?.({ data: JSON.stringify(topics) })
  }

  /** The line for updates opens, for the first time or again after a break. */
  connect(): void {
    for (const line of this.#lines) line.onopen?.()
  }

  async #answer(path: string, init: RequestInit): Promise<Response> {
    const url = new URL(path, 'http://site.test')
    const body = typeof init.body === 'string' ? (JSON.parse(init.body) as unknown) : init.body
    const asked: Asked = { route: `${init.method ?? 'GET'} ${url.pathname}`, query: url.searchParams, body }
    this.asked.push(asked)
    const known = this.#routes.has(asked.route)
    const answer = this.#routes.get(asked.route)
    const said: unknown = await (typeof answer === 'function' ? (answer as (asked: Asked) => unknown)(asked) : answer)
    init.signal?.throwIfAborted()
    if (said === GONE) throw new TypeError('Failed to fetch')
    if (said instanceof Response) return said
    if (said instanceof No) return Response.json({ error: { code: said.code, ...said.details } }, { status: said.status })
    if (!known) return Response.json({ error: { code: 'not-found' } }, { status: 404 })
    return said === undefined ? new Response(null, { status: 204 }) : Response.json(said)
  }
}

class PretendLine {
  static readonly CLOSED = 2
  readyState = 1
  onopen: (() => void) | undefined
  onmessage: ((event: { data: string }) => void) | undefined
  onerror: (() => void) | undefined
  readonly #closed: () => void

  constructor(closed: () => void) {
    this.#closed = closed
  }

  close(): void {
    this.readyState = PretendLine.CLOSED
    this.#closed()
  }
}
