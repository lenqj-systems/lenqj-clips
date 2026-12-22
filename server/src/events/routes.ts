import { Hono } from 'hono'
import { streamSSE } from 'hono/streaming'
import { SECOND } from '../lib/clock.ts'
import { signedIn, type Env } from '../lib/http.ts'
import type { Services } from '../services.ts'

/** Often enough that no proxy on the way takes the silence for a dead connection. */
const STILL_HERE_MS = 25 * SECOND

/** /api/events: an open line to the player's page, naming what changed (events/hub.ts). */
export function eventRoutes({ hub }: Services): Hono<Env> {
  const routes = new Hono<Env>()
  routes.get('/', (c) => {
    const player = signedIn(c)
    // Tells nginx not to hold the events back.
    c.header('X-Accel-Buffering', 'no')
    return streamSSE(c, async (stream) => {
      const stop = hub.listen(player.id, (topics) => void stream.writeSSE({ data: JSON.stringify(topics) }))
      stream.onAbort(stop)
      while (!stream.aborted && !stream.closed) {
        await stream.write(': still here\n\n')
        await stream.sleep(STILL_HERE_MS)
      }
      stop()
    })
  })
  return routes
}
