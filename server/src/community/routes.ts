import { Hono } from 'hono'
import { z } from 'zod'
import type { TrendingPeriod, WireSwitch } from '../contract.ts'
import { body, signedIn, type Env } from '../lib/http.ts'
import { notFound } from '../lib/refusal.ts'
import type { Services } from '../services.ts'

const PERIODS: readonly TrendingPeriod[] = ['day', 'week', 'month']
const LONGEST_COMMENT = 500

/** One line of plain text: marks that hide or reorder what is around them are taken out. */
const commentText = z.object({
  text: z
    .string()
    .max(4 * LONGEST_COMMENT)
    .transform((text) => text.replace(/[\p{Cc}\p{Zl}\p{Zp}\s]+/gu, ' ').replace(/[\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '').trim())
    .pipe(z.string().min(1).max(LONGEST_COMMENT)),
})

/** A switch: posted or not, followed or not, +rep or not. */
const onOff: z.ZodType<WireSwitch> = z.object({ on: z.boolean() })

/** What anyone can look at, mounted at /api. */
export function communityRoutes({ community, players, hub }: Services): Hono<Env> {
  const routes = new Hono<Env>()
  const found = <T>(answer: T | undefined): T => {
    if (answer === undefined) throw notFound()
    return answer
  }

  routes.get('/community', (c) => {
    const asked = c.req.query('period')
    return c.json(community.feed(PERIODS.find((period) => period === asked) ?? 'week', c.get('player')?.id))
  })
  // Before anyone posted enough for one, there is none: that is an answer, not a mistake.
  routes.get('/showcase', (c) => c.json(community.showcase() ?? null))
  routes.get('/top', (c) => c.json(community.week(c.get('player')?.id)))
  routes.get('/search', (c) => c.json(community.search(c.req.query('q') ?? '', c.get('player')?.id)))
  routes.get('/clips/:id', (c) => c.json(found(community.thread(c.req.param('id'), c.get('player')?.id))))

  routes.get('/creators/:handle', (c) => c.json(found(community.creator(c.req.param('handle'), c.get('player')?.id))))
  routes.get('/profiles/:handle', (c) => c.json(found(community.profile(c.req.param('handle'), c.get('player')?.id))))
  routes.put('/creators/:handle/follow', async (c) => {
    const player = signedIn(c)
    const { on } = await body(c, onOff)
    const other = found(players.byHandle(c.req.param('handle')))
    players.follow(player.id, other.id, on)
    hub.tell(player.id, 'community', 'social', 'sharing')
    hub.tell(other.id, 'sharing', 'social')
    return c.body(null, 204)
  })

  return routes
}

/** /api/videos: what players do with one video. */
export function videoRoutes({ community, teammates, videos, viewers, limits, visitor }: Services): Hono<Env> {
  const routes = new Hono<Env>()

  routes.get('/:id', (c) => {
    const page = community.video(c.req.param('id'), c.get('player')?.id)
    if (!page) throw notFound()
    return c.json(page)
  })

  // Public, or private again: the one switch behind Post to community, Make private and Copy link.
  routes.get('/:id/post', (c) => {
    const answer: WireSwitch = { on: videos.own(signedIn(c).id, c.req.param('id')).posted_at !== null }
    return c.json(answer)
  })
  routes.put('/:id/post', async (c) => {
    const player = signedIn(c)
    limits.write.check(player.id)
    const id = c.req.param('id')
    const { on } = await body(c, onOff)
    if (on) teammates.checkPosting(player, id)
    videos.setPosted(player.id, id, on)
    return c.body(null, 204)
  })

  routes.put('/:id/rep', async (c) => {
    const player = signedIn(c)
    limits.write.check(player.id)
    videos.setRep(player.id, c.req.param('id'), (await body(c, onOff)).on)
    return c.body(null, 204)
  })

  routes.post('/:id/comments', async (c) => {
    const player = signedIn(c)
    limits.comment.check(player.id)
    const { text } = await body(c, commentText)
    return c.json(community.toComment(videos.comment(player.id, c.req.param('id'), text)), 201)
  })

  // The site says so once a video has played for a moment.
  routes.post('/:id/view', (c) => {
    const playerId = c.get('player')?.id
    const address = visitor(c)
    limits.view.check(address)
    videos.view(c.req.param('id'), { playerId, hash: viewers.hash(playerId ?? `${address} ${c.req.header('user-agent') ?? ''}`) })
    return c.body(null, 204)
  })

  return routes
}
