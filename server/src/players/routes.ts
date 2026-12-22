import { Hono } from 'hono'
import { z } from 'zod'
import { signOut } from '../auth/routes.ts'
import type { PageSettings, Session } from '../contract.ts'
import { body, signedIn, type Env } from '../lib/http.ts'
import type { Services } from '../services.ts'
import { toPlayer, type PlayerRow } from './players.ts'

/** /api/session: who is signed in. Signing in starts at /auth/steam. */
export function sessionRoutes(services: Services): Hono<Env> {
  const routes = new Hono<Env>()
  routes.get('/', (c) => {
    const player = c.get('player')
    // `linked` stays empty until matches can come in on their own.
    const session: Session | null = player ? { player: toPlayer(player), linked: [] } : null
    return c.json(session)
  })
  routes.delete('/', (c) => {
    signOut(services, c)
    return c.body(null, 204)
  })
  return routes
}

/** /api/settings: what the player's page shows. */
export function settingsRoutes({ players, videos, hub }: Services): Hono<Env> {
  const page = (player: PlayerRow): PageSettings => {
    const posted = videos.postedBy(player.id)
    return {
      showStats: player.show_stats === 1,
      // There is no trust estimate to show until demos are read for it.
      showTrust: false,
      followers: players.followers(player.id),
      plays: posted.filter((video) => video.kind === 'play').length,
      montages: posted.filter((video) => video.kind === 'montage').length,
    }
  }

  const routes = new Hono<Env>()
  routes.get('/page', (c) => c.json(page(signedIn(c))))
  routes.put('/page', async (c) => {
    const player = signedIn(c)
    const { showStats } = await body(c, z.object({ showStats: z.boolean() }))
    players.setShowStats(player.id, showStats)
    hub.tell(player.id, 'sharing', 'social')
    return c.body(null, 204)
  })
  return routes
}
