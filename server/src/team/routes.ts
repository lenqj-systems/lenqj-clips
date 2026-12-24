import { Hono } from 'hono'
import { signedIn, type Env } from '../lib/http.ts'
import type { Services } from '../services.ts'

/** /api/team: the player's teammates. */
export function teamRoutes({ teammates }: Services): Hono<Env> {
  const routes = new Hono<Env>()
  // Null for a match without a team to show.
  routes.get('/matches/:matchId', (c) => c.json(teammates.matchTeam(signedIn(c), c.req.param('matchId'))))
  return routes
}

/** /api/claims: the link a teammate is sent. It opens for whoever has it, signed in or not. */
export function claimRoutes({ teammates }: Services): Hono<Env> {
  const routes = new Hono<Env>()
  routes.get('/:code', (c) => c.json(teammates.claim(c.req.param('code'), c.get('player')?.id)))
  return routes
}
