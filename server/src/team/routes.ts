import { Hono } from 'hono'
import { z } from 'zod'
import { TEAM_MAX, TEAM_MIN_OTHERS, TEAM_NAME_MAX } from '../contract.ts'
import { body, signedIn, type Ctx, type Env } from '../lib/http.ts'
import { oneLine } from '../lib/text.ts'
import type { PlayerRow } from '../players/players.ts'
import type { Services } from '../services.ts'

const newTeam = z.object({
  name: oneLine(TEAM_NAME_MAX, 1),
  tag: z.string().max(40),
  players: z
    .array(z.string().max(40))
    .min(TEAM_MIN_OTHERS)
    .max(TEAM_MAX - 1)
    .refine((ids) => new Set(ids).size === ids.length, 'each player once'),
})
const ofMatch = z.object({ matchId: z.string().max(40) })

/** /api/team: the player's team, and their teammates in one match. */
export function teamRoutes({ teammates, teams, candidates, rosters, montages, limits }: Services): Hono<Env> {
  const routes = new Hono<Env>()
  const changing = changes(limits)

  // Null for a player without a team, and for a match without teammates to show.
  routes.get('/', (c) => c.json(teams.of(signedIn(c))))
  routes.get('/matches/:matchId', (c) => c.json(teammates.matchTeam(signedIn(c), c.req.param('matchId'))))

  routes.get('/candidates', (c) => c.json(candidates.of(signedIn(c))))
  routes.post('/', async (c) => c.json(candidates.make(changing(c), await body(c, newTeam)), 201))
  routes.post('/leave', (c) => {
    rosters.leave(changing(c))
    return c.body(null, 204)
  })
  routes.delete('/members/:id', (c) => {
    rosters.remove(changing(c), c.req.param('id'))
    return c.body(null, 204)
  })

  routes.post('/montages', async (c) => {
    const player = changing(c)
    await teams.makeMontage(player, (await body(c, ofMatch)).matchId)
    return c.body(null, 204)
  })
  routes.post('/montages/:id/retry', (c) => {
    montages.retry(changing(c).id, c.req.param('id'))
    return c.body(null, 204)
  })

  routes.get('/invites', (c) => c.json(teams.waiting(signedIn(c))))
  return routes
}

/** /api/invites: the link into a team. It opens for whoever has it, signed in or not. */
export function inviteRoutes({ teams, rosters, limits }: Services): Hono<Env> {
  const routes = new Hono<Env>()
  const changing = changes(limits)

  routes.get('/:code', (c) => c.json(teams.invite(c.req.param('code'), c.get('player'))))
  routes.post('/:code/accept', (c) => {
    rosters.join(changing(c), c.req.param('code'))
    return c.body(null, 204)
  })
  routes.post('/:code/decline', (c) => {
    rosters.decline(changing(c), c.req.param('code'))
    return c.body(null, 204)
  })
  return routes
}

/** /api/claims: the link a teammate is sent. It opens for whoever has it, signed in or not. */
export function claimRoutes({ teammates }: Services): Hono<Env> {
  const routes = new Hono<Env>()
  routes.get('/:code', (c) => c.json(teammates.claim(c.req.param('code'), c.get('player')?.id)))
  return routes
}

/** The signed-in player, who is about to change something. */
function changes(limits: Services['limits']): (c: Ctx) => PlayerRow {
  return (c) => {
    const player = signedIn(c)
    limits.write.check(player.id)
    return player
  }
}
