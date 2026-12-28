import { Hono, type MiddlewareHandler } from 'hono'
import { compress } from 'hono/compress'
import { secureHeaders } from 'hono/secure-headers'
import { authRoutes, whoIsAsking } from './auth/routes.ts'
import { communityRoutes, videoRoutes } from './community/routes.ts'
import type { Config } from './config.ts'
import { demoRoutes } from './demos/routes.ts'
import { eventRoutes } from './events/routes.ts'
import type { Env } from './lib/http.ts'
import { notFound, Refusal } from './lib/refusal.ts'
import { libraryRoutes, statsRoutes } from './matches/routes.ts'
import { sessionRoutes, settingsRoutes } from './players/routes.ts'
import type { Services } from './services.ts'
import { site } from './site/site.ts'
import { studioRoutes } from './studio/routes.ts'
import { claimRoutes, inviteRoutes, teamRoutes } from './team/routes.ts'
import { mediaRoutes } from './videos/routes.ts'
import { workerRoutes } from './worker/routes.ts'

/** The whole server as one request handler. Everything it needs comes in `services`, so a test can run it alone. */
export function createApp(services: Services): Hono<Env> {
  const { config, log } = services
  const app = new Hono<Env>()

  app.onError((error, c) => {
    if (error instanceof Refusal) return c.json({ error: { code: error.code, ...error.details } }, error.status)
    log.error(`${c.req.method} ${c.req.path} broke`, error)
    return c.json({ error: { code: 'broken' } }, 500)
  })
  app.use(headers(config))

  // The site's own API, for whoever is signed in on this browser.
  const api = new Hono<Env>()
  api.use(compress(), fresh, sameOrigin(config), whoIsAsking(services))
  api.route('/session', sessionRoutes(services))
  api.route('/events', eventRoutes(services))
  api.route('/library', libraryRoutes(services))
  api.route('/stats', statsRoutes(services))
  api.route('/demos', demoRoutes(services))
  api.route('/studio', studioRoutes(services))
  api.route('/team', teamRoutes(services))
  api.route('/claims', claimRoutes(services))
  api.route('/invites', inviteRoutes(services))
  api.route('/videos', videoRoutes(services))
  api.route('/settings', settingsRoutes(services))
  api.route('/', communityRoutes(services))
  api.all('*', () => {
    throw notFound()
  })
  app.route('/api', api)

  app.route('/auth', authRoutes(services))
  app.use('/media/*', whoIsAsking(services))
  app.route('/media', mediaRoutes(services))
  app.route('/worker', workerRoutes(services))

  app.use(compress(), site(services))
  app.notFound((c) => c.json({ error: { code: 'not-found' } }, 404))
  return app
}

/** What a page of the site may load and who may frame it: its own files, and Steam's avatars. */
function headers({ publicUrl }: Config): MiddlewareHandler<Env> {
  const self = "'self'"
  return secureHeaders({
    contentSecurityPolicy: {
      defaultSrc: [self],
      imgSrc: [self, 'data:', 'https://*.steamstatic.com'],
      mediaSrc: [self],
      objectSrc: ["'none'"],
      baseUri: ["'none'"],
      formAction: [self],
      frameAncestors: ["'none'"],
    },
    strictTransportSecurity: publicUrl.protocol === 'https:' ? 'max-age=31536000' : false,
    referrerPolicy: 'strict-origin-when-cross-origin',
    xFrameOptions: 'DENY',
  })
}

/** Answers about a player are for now, not for a cache. */
const fresh: MiddlewareHandler<Env> = async (c, next) => {
  c.header('cache-control', 'no-store')
  await next()
}

/** Changes are only taken from our own pages, so another site cannot make a signed-in browser do something here. */
function sameOrigin({ publicUrl }: Config): MiddlewareHandler<Env> {
  return async (c, next) => {
    const reads = c.req.method === 'GET' || c.req.method === 'HEAD'
    if (!reads && c.req.header('origin') !== publicUrl.origin) throw new Refusal(403, 'wrong-origin')
    await next()
  }
}
