import type { ContentfulStatusCode } from 'hono/utils/http-status'
import type { RefusalCode } from '../contract.ts'

/**
 * What only the engine's worker hears: its password is wrong, its job went to someone else, or a teammate's
 * videos are not needed any more, because their own copy of the demo came in.
 */
type WorkerCode = 'wrong-token' | 'lost-job' | 'not-needed'

/** "No", with the reason as a code. The site turns the code into words, so none are written here. */
export class Refusal extends Error {
  readonly status: ContentfulStatusCode
  readonly code: RefusalCode | WorkerCode
  readonly details: Readonly<Record<string, unknown>>

  constructor(status: ContentfulStatusCode, code: RefusalCode | WorkerCode, details: Readonly<Record<string, unknown>> = {}) {
    super(code)
    this.name = 'Refusal'
    this.status = status
    this.code = code
    this.details = details
  }
}

/** Also the answer for something that exists but is not this player's: its existence is theirs to tell. */
export function notFound(): Refusal {
  return new Refusal(404, 'not-found')
}
