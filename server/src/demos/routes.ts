import { Hono } from 'hono'
import { z } from 'zod'
import { body, bytes, numberIn, signedIn, type Env } from '../lib/http.ts'
import type { Services } from '../services.ts'

const newDemo = z.object({
  fileName: z.string().min(1).max(500),
  sizeBytes: z.number().int().min(0),
  modifiedAt: z.iso.datetime({ offset: true }).optional(),
})

/** /api/demos: a player's demos on their way to plays. */
export function demoRoutes({ demos, limits }: Services): Hono<Env> {
  const routes = new Hono<Env>()

  routes.get('/', (c) => c.json(demos.list(signedIn(c).id)))

  // A file goes up in parts: one POST that names it, then PUTs until it is whole.
  routes.post('/', async (c) => {
    const player = signedIn(c)
    limits.write.check(player.id)
    return c.json(await demos.begin(player.id, await body(c, newDemo)), 201)
  })
  routes.put('/:id/file', async (c) => c.json(await demos.receive(signedIn(c).id, c.req.param('id'), numberIn(c, 'offset'), bytes(c))))

  routes.post('/:id/retry', (c) => c.json(demos.retry(signedIn(c).id, c.req.param('id'))))
  routes.delete('/:id', async (c) => {
    await demos.remove(signedIn(c).id, c.req.param('id'))
    return c.body(null, 204)
  })
  return routes
}
