import { Hono } from 'hono'
import { signedIn, type Env } from '../lib/http.ts'
import { notFound } from '../lib/refusal.ts'
import type { Services } from '../services.ts'

/** /api/library: a player's matches and plays. */
export function libraryRoutes({ matches }: Services): Hono<Env> {
  const routes = new Hono<Env>()
  routes.get('/', (c) => c.json(matches.library(signedIn(c).id)))
  routes.post('/:matchId/seen', (c) => {
    matches.markSeen(signedIn(c).id, c.req.param('matchId'))
    return c.body(null, 204)
  })
  return routes
}

/** /api/stats: the numbers behind them. */
export function statsRoutes({ stats }: Services): Hono<Env> {
  const routes = new Hono<Env>()
  // Null before the first match.
  routes.get('/overview/:gameId', (c) => c.json(stats.overview(signedIn(c).id, c.req.param('gameId')) ?? null))
  routes.get('/matches/:matchId', (c) => {
    const detail = stats.match(signedIn(c).id, c.req.param('matchId'))
    if (!detail) throw notFound()
    return c.json(detail)
  })
  return routes
}
