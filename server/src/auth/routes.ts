import { Hono, type MiddlewareHandler } from 'hono'
import { deleteCookie, getCookie, setCookie } from 'hono/cookie'
import type { Services } from '../services.ts'
import type { Ctx, Env } from '../lib/http.ts'
import { newSecret, sameSecret } from '../lib/ids.ts'
import { SESSION_LASTS_MS } from './sessions.ts'

/** How long the player can take on Steam's page. */
const SIGN_IN_SEC = 15 * 60

function cookies({ config }: Services) {
  const secure = config.publicUrl.protocol === 'https:'
  // The __Host- name makes the browser refuse the cookie from anywhere but this exact address, over https.
  const session = secure ? '__Host-lenqj' : 'lenqj'
  const started = secure ? '__Secure-lenqj-sign-in' : 'lenqj-sign-in'
  const base = { httpOnly: true, sameSite: 'Lax', secure } as const
  return {
    session,
    keep: (c: Ctx, secret: string) => setCookie(c, session, secret, { ...base, path: '/', maxAge: SESSION_LASTS_MS / 1000 }),
    forget: (c: Ctx) => deleteCookie(c, session, { path: '/', secure }),
    started,
    start: (c: Ctx, state: string) => setCookie(c, started, state, { ...base, path: '/auth', maxAge: SIGN_IN_SEC }),
    clearStart: (c: Ctx) => deleteCookie(c, started, { path: '/auth', secure }),
  }
}

/** Finds who is asking, from their cookie, before any route runs. */
export function whoIsAsking(services: Services): MiddlewareHandler<Env> {
  const cookie = cookies(services)
  return async (c, next) => {
    const secret = getCookie(c, cookie.session)
    const found = secret ? services.sessions.find(secret) : undefined
    c.set('player', found?.player)
    if (secret && found?.renewed) cookie.keep(c, secret)
    await next()
  }
}

export function signOut(services: Services, c: Ctx): void {
  const cookie = cookies(services)
  const secret = getCookie(c, cookie.session)
  if (secret) services.sessions.end(secret)
  cookie.forget(c)
}

/** /auth/steam sends the player to Steam; /auth/steam/return is where Steam sends them back. */
export function authRoutes(services: Services): Hono<Env> {
  const { config, players, sessions, signIn, teammates, rosters, clock, limits, log } = services
  const cookie = cookies(services)
  const address = (path: string) => new URL(path, config.publicUrl)

  const returnTo = (state: string, next: string) => {
    const url = address('/auth/steam/return')
    url.search = new URLSearchParams({ state, next }).toString()
    return url.href
  }

  /** Only an address on this site is a place to come back to. */
  const onSite = (next: string | undefined) => {
    if (!next?.startsWith('/') || !URL.canParse(next, config.publicUrl.href)) return '/'
    const url = address(next)
    return url.origin === config.publicUrl.origin ? `${url.pathname}${url.search}${url.hash}` : '/'
  }

  const routes = new Hono<Env>()

  routes.get('/steam', (c) => {
    limits.signIn.check(services.visitor(c))
    const state = newSecret()
    cookie.start(c, state)
    return c.redirect(signIn.startUrl(returnTo(state, onSite(c.req.query('next')))))
  })

  routes.get('/steam/return', async (c) => {
    limits.signIn.check(services.visitor(c))
    const next = onSite(c.req.query('next'))
    const failed = `/sign-in?${new URLSearchParams({ failed: 'steam', next })}`
    // The state ties the answer to the browser that asked, so nobody can be signed in to someone else's account by a link.
    const state = c.req.query('state') ?? ''
    const started = getCookie(c, cookie.started)
    cookie.clearStart(c)
    if (!started || !sameSecret(started, state)) return c.redirect(failed)

    const answer = new URL(c.req.url).searchParams
    const verified = await signIn.verify(answer, returnTo(state, next), clock()).catch((error: unknown) => {
      log.error('Steam did not answer the sign-in check.', error)
      return undefined
    })
    if (!verified || !sessions.useAnswer(verified.nonce)) return c.redirect(failed)

    const profile = await signIn.profile(verified.steamId)
    const isNew = !players.bySteamId(verified.steamId)?.joined_at
    const player = players.fromSteam(verified.steamId, profile)
    if (isNew) teammates.joined(player)
    rosters.tellTeamsOf(player.id)
    cookie.keep(c, sessions.start(player.id))
    return c.redirect(next)
  })

  return routes
}
