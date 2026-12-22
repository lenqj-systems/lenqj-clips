import { Hono } from 'hono'
import { z } from 'zod'
import { matchFacts } from '../games/facts.ts'
import { gameOf } from '../games/index.ts'
import { HEARTBEAT_SEC, MAX_ATTEMPTS } from '../jobs/jobs.ts'
import { body, bytes, numberIn, type Env } from '../lib/http.ts'
import { sameSecret } from '../lib/ids.ts'
import { notFound, Refusal } from '../lib/refusal.ts'
import { sendFile } from '../lib/sendFile.ts'
import type { Services } from '../services.ts'
import { isPart } from '../videos/videos.ts'

const count = z.number().int().min(0).max(10_000)

/** Where a worker can say it is: the steps a player sees on their demo. */
const step = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('finding'), at: z.object({ round: count, rounds: count }).optional() }),
  z.object({ kind: z.literal('cutting'), play: count, plays: count }),
  z.object({ kind: z.literal('montage') }),
])

const failure = z.discriminatedUnion('reason', [
  // The demo's own fault: it is not a demo after all, or the player is not in it.
  z.object({ reason: z.enum(['not-a-demo', 'not-in-demo']) }),
  // Ours. `again` is false when another try cannot help.
  z.object({ reason: z.literal('broken'), error: z.string().max(4000).default(''), again: z.boolean().default(true) }),
])

/**
 * /worker: how the highlights engine works for the platform. It asks for a demo, says how far it is, and sends
 * back the match and each video as soon as it has it. Only this side of the server is for machines: the engine
 * reaches out to it, so the computer it runs on needs no open door. Its side is engine/platform_worker.py.
 */
export function workerRoutes({ config, intake, demos }: Services): Hono<Env> {
  const routes = new Hono<Env>()
  // Goes on the videos, so there is none while the site only runs on one's own computer: nobody else could open it.
  const siteAddress = config.publicUrl.protocol === 'https:' ? config.publicUrl.host : undefined

  routes.use(async (c, next) => {
    const [scheme, token = ''] = (c.req.header('authorization') ?? '').split(' ')
    if (scheme !== 'Bearer' || !sameSecret(token, config.workerToken)) throw new Refusal(401, 'wrong-token')
    await next()
  })

  routes.post('/jobs/claim', async (c) => {
    const { worker } = await body(c, z.object({ worker: z.string().min(1).max(100) }))
    const work = intake.claim(worker)
    if (!work) return c.body(null, 204)
    const { job, demo, player } = work
    return c.json({
      id: job.id,
      lease: job.lease,
      heartbeatSec: HEARTBEAT_SEC,
      attempt: job.attempt,
      lastAttempt: job.attempt >= MAX_ATTEMPTS,
      gameId: demo.game_id,
      siteAddress,
      demo: { id: demo.id, fileName: demo.file_name, sizeBytes: demo.size_bytes, date: demo.file_date },
      player: { steamId: player.steam_id, name: player.name },
      videos: intake.videosOf(demo),
    })
  })

  // Every other call is about one job, and only from whoever holds it now.
  const job = new Hono<Env>()
  const held = (c: Parameters<typeof numberIn>[0]) => intake.held(c.req.param('jobId') ?? '', c.req.header('x-lease') ?? '')

  job.on(['GET', 'HEAD'], '/demo', (c) => sendFile(c, { path: demos.file(held(c).demo.id), type: 'application/octet-stream', cache: 'no-store' }))

  job.post('/progress', async (c) => {
    intake.progress(held(c), (await body(c, z.object({ step: step.optional() }))).step)
    return c.body(null, 204)
  })

  job.put('/match', async (c) => {
    const facts = await body(c, matchFacts)
    const goOn = intake.openMatch(held(c), facts)
    // The montage names the map the way the site does.
    const game = gameOf(facts.gameId)
    return c.json({ goOn, mapName: game?.mapName(game.mapId(facts.map)) ?? facts.map })
  })

  job.put('/videos/:key/:part', async (c) => {
    const part = c.req.param('part')
    if (!isPart(part)) throw notFound()
    const received = await intake.receive(held(c), c.req.param('key'), part, bytes(c), { offset: numberIn(c, 'offset'), size: numberIn(c, 'size') })
    return c.json({ received })
  })

  job.post('/videos/:key/ready', async (c) => {
    const { durationSec } = await body(c, z.object({ durationSec: z.number().positive().max(7200) }))
    intake.videoReady(held(c), c.req.param('key'), durationSec)
    return c.body(null, 204)
  })

  job.post('/done', async (c) => {
    await intake.finish(held(c))
    return c.body(null, 204)
  })

  job.post('/release', (c) => {
    intake.release(held(c))
    return c.body(null, 204)
  })

  job.post('/fail', async (c) => {
    const work = held(c)
    const said = await body(c, failure)
    if (said.reason === 'broken') await intake.giveBack(work, said.error, said.again)
    else await intake.refuse(work, said.reason)
    return c.body(null, 204)
  })

  routes.route('/jobs/:jobId', job)
  return routes
}
