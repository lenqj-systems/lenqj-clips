import { Hono } from 'hono'
import { z } from 'zod'
import { DEMO_JOB } from '../demos/demos.ts'
import { matchFacts, type MatchFacts } from '../games/facts.ts'
import { gameOf } from '../games/index.ts'
import { HEARTBEAT_SEC, MAX_ATTEMPTS } from '../jobs/jobs.ts'
import { body, bytes, numberIn, type Ctx, type Env } from '../lib/http.ts'
import { sameSecret } from '../lib/ids.ts'
import { notFound, Refusal } from '../lib/refusal.ts'
import { sendFile } from '../lib/sendFile.ts'
import type { Services } from '../services.ts'
import { MONTAGE_JOB } from '../studio/montages.ts'
import { TEAM_JOB } from '../team/teammates.ts'
import { isPart, PARTS } from '../videos/videos.ts'
import type { Opened } from './intake.ts'

const count = z.number().int().min(0).max(10_000)

/** Where a worker can say it is with a demo: the steps its player sees. */
const step = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('finding'), at: z.object({ round: count, rounds: count }).optional() }),
  z.object({ kind: z.literal('cutting'), play: count, plays: count }),
  z.object({ kind: z.literal('montage') }),
])

/** An engine says which kinds of work it knows, so it never gets one from after its time. */
const asking = z.object({ worker: z.string().min(1).max(100), kinds: z.array(z.string().max(40)).max(20).default([DEMO_JOB]) })

const failure = z.discriminatedUnion('reason', [
  // The demo's own fault: it is not a demo after all, or the player is not in it.
  z.object({ reason: z.enum(['not-a-demo', 'not-in-demo']) }),
  // Ours. `again` is false when another try cannot help.
  z.object({ reason: z.literal('broken'), error: z.string().max(4000).default(''), again: z.boolean().default(true) }),
])

/**
 * /worker: how the highlights engine works for the platform. It asks for a job, says how far it is, and sends back
 * each video as soon as it has it. A demo becomes its player's match and plays, then comes back for their teammates;
 * a montage a player put together only needs its plays joined. Only this side of the server is for machines: the
 * engine reaches out to it, so the computer it runs on needs no open door. Its side is engine/platform_worker.py.
 */
export function workerRoutes({ config, line, intake, montages }: Services): Hono<Env> {
  const routes = new Hono<Env>()
  // Goes on the videos, so there is none while the site only runs on one's own computer: nobody else could open it.
  const siteAddress = config.publicUrl.protocol === 'https:' ? config.publicUrl.host : undefined

  routes.use(async (c, next) => {
    const [scheme, token = ''] = (c.req.header('authorization') ?? '').split(' ')
    if (scheme !== 'Bearer' || !sameSecret(token, config.workerToken)) throw new Refusal(401, 'wrong-token')
    await next()
  })

  routes.post('/jobs/claim', async (c) => {
    const { worker, kinds } = await body(c, asking)
    const claimed = line.claim(worker, kinds)
    if (!claimed) return c.body(null, 204)
    const { id, kind, lease, attempt } = claimed.job
    return c.json({ id, kind, lease, heartbeatSec: HEARTBEAT_SEC, attempt, lastAttempt: attempt >= MAX_ATTEMPTS, siteAddress, ...claimed.brief })
  })

  // Every other call is about one job, and only from whoever holds it now. Some are only for some kinds of work.
  const job = new Hono<Env>()
  const held = (c: Ctx, ...kinds: string[]) => {
    const job = line.held(c.req.param('jobId') ?? '', c.req.header('x-lease') ?? '')
    if (kinds.length > 0 && !kinds.includes(job.kind)) throw notFound()
    return job
  }

  job.post('/progress', async (c) => {
    const { step: at } = await body(c, z.object({ step: step.optional() }))
    return c.json(line.progress(held(c), at))
  })

  // ---------------------------------------------------------------- a demo

  const demoJob = (c: Ctx) => held(c, DEMO_JOB, TEAM_JOB)
  /** The engine names a map the way the site does. */
  const opened = (facts: MatchFacts, { goOn, videos }: Opened) => {
    const game = gameOf(facts.gameId)
    return { goOn, videos, mapName: game?.mapName(game.mapId(facts.map)) ?? facts.map }
  }

  job.on(['GET', 'HEAD'], '/demo', (c) => sendFile(c, { path: intake.demoFile(demoJob(c)), type: 'application/octet-stream', cache: 'no-store' }))
  job.put('/match', async (c) => {
    const facts = await body(c, matchFacts)
    return c.json(opened(facts, intake.openMatch(demoJob(c), facts)))
  })
  job.put('/players/:steamId/match', async (c) => {
    const facts = await body(c, matchFacts)
    return c.json(opened(facts, intake.openMateMatch(demoJob(c), c.req.param('steamId'), facts)))
  })

  // ---------------------------------------------------------------- a montage

  job.on(['GET', 'HEAD'], '/plays/:playId/:part', (c) => {
    const { playId, part } = c.req.param()
    if (!isPart(part)) throw notFound()
    return sendFile(c, { path: montages.playFile(held(c, MONTAGE_JOB), playId, part), type: PARTS[part].type, cache: 'no-store' })
  })

  // ---------------------------------------------------------------- what comes of it

  // The player's own videos, and in the same way those of a teammate.
  for (const whose of ['', '/players/:steamId']) {
    job.put(`${whose}/videos/:key/:part`, async (c: Ctx) => {
      const { steamId, key = '', part = '' } = c.req.param()
      if (!isPart(part)) throw notFound()
      const received = await line.receive(held(c), { key, steamId }, part, bytes(c), { offset: numberIn(c, 'offset'), size: numberIn(c, 'size') })
      return c.json({ received })
    })
    job.post(`${whose}/videos/:key/ready`, async (c: Ctx) => {
      const { steamId, key = '' } = c.req.param()
      const { durationSec } = await body(c, z.object({ durationSec: z.number().positive().max(7200) }))
      line.videoReady(held(c), { key, steamId }, durationSec)
      return c.body(null, 204)
    })
  }

  job.post('/done', async (c) => c.json(await line.finish(held(c))))

  job.post('/release', (c) => {
    line.release(held(c))
    return c.body(null, 204)
  })

  job.post('/fail', async (c) => {
    const work = held(c)
    const said = await body(c, failure)
    if (said.reason === 'broken') await line.giveBack(work, said.error, said.again)
    else await line.refuse(work, said.reason)
    return c.body(null, 204)
  })

  routes.route('/jobs/:jobId', job)
  return routes
}
