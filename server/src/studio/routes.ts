import { Hono } from 'hono'
import { z } from 'zod'
import { LONGEST_MONTAGE_NAME, MONTAGE_PLAYS } from '../contract.ts'
import { body, signedIn, type Env } from '../lib/http.ts'
import { oneLine } from '../lib/text.ts'
import type { Services } from '../services.ts'

const newMontage = z.object({
  playIds: z.array(z.string().max(40)).min(MONTAGE_PLAYS.min).max(MONTAGE_PLAYS.max),
  title: oneLine(LONGEST_MONTAGE_NAME).optional(),
})

/** /api/studio: the videos a player makes from their own plays. */
export function studioRoutes({ montages, limits }: Services): Hono<Env> {
  const routes = new Hono<Env>()

  routes.get('/montages', (c) => c.json(montages.of(signedIn(c).id)))
  routes.post('/montages', async (c) => {
    const player = signedIn(c)
    limits.write.check(player.id)
    return c.json(await montages.make(player.id, await body(c, newMontage)), 201)
  })
  routes.post('/montages/:id/retry', (c) => c.json(montages.retry(signedIn(c).id, c.req.param('id'))))
  routes.delete('/montages/:id', async (c) => {
    await montages.remove(signedIn(c).id, c.req.param('id'))
    return c.body(null, 204)
  })
  return routes
}
