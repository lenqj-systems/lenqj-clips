import type { RefusalCode } from './http/wire'

/** Why something could not be done: the server's own reason, or that nobody answered. */
export type Reason = RefusalCode | 'unreachable'

/** Something the platform did not do, with a reason the site can put into words (parts/useFailed.ts). */
export class Refused extends Error {
  readonly reason: Reason
  /** What the server said along with it: { limit: 5 }. */
  readonly details: Readonly<Record<string, unknown>>

  constructor(reason: Reason, details: Readonly<Record<string, unknown>> = {}) {
    super(`The server did not do it: ${reason}.`)
    this.name = 'Refused'
    this.reason = reason
    this.details = details
  }
}

export function isRefused(error: unknown, ...reasons: readonly Reason[]): error is Refused {
  return error instanceof Refused && (reasons.length === 0 || reasons.includes(error.reason))
}
