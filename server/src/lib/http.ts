import type { Context } from 'hono'
import { z } from 'zod'
import type { PlayerRow } from '../players/players.ts'
import { Refusal } from './refusal.ts'

/** What every request carries: who is asking, when they are signed in. */
export interface Env {
  Variables: { player: PlayerRow | undefined }
}

export type Ctx = Context<Env>

/** The signed-in player; a visitor is told to sign in. */
export function signedIn(c: Ctx): PlayerRow {
  const player = c.get('player')
  if (!player) throw new Refusal(401, 'sign-in')
  return player
}

/** The JSON body, checked against what the route expects. */
export async function body<T extends z.ZodType>(c: Context, schema: T): Promise<z.infer<T>> {
  const sent: unknown = await c.req.json().catch(() => undefined)
  const read = schema.safeParse(sent)
  if (!read.success) throw new Refusal(400, 'invalid', { problems: z.prettifyError(read.error) })
  return read.data
}

/** A whole number from the address, like ?offset=8388608. */
export function numberIn(c: Context, name: string): number {
  const text = c.req.query(name) ?? ''
  if (!/^\d{1,15}$/.test(text)) throw new Refusal(400, 'invalid', { problems: `${name} must be a whole number` })
  return Number(text)
}

/** The bytes of a request, for a file. None at all is fine: whoever has a file whole already asks for it to be closed that way. */
export function bytes(c: Context): ReadableStream<Uint8Array> {
  return c.req.raw.body ?? new Blob([]).stream()
}
