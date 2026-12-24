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
import { TEAM_JOB } from '../team/teammates.ts'
import { isPart } from '../videos/videos.ts'
import { KINDS, type Opened } from './intake.ts'

const count = z.number().int().min(0).max(10_000)

/** Where a worker can say it is: the steps a player sees on their demo. */
const step = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('finding'), at: z.object({ round: count, rounds: count }).optional() }),
  z.object({ kind: z.literal('cutting'), play: count, plays: count }),
  z.object({ kind: z.literal('montage') }),
])

/** An engine says which kinds of work it knows, so one from before a new kind never gets it. */
const asking = z.object({ worker: z.string().min(1).max(100), kinds: z.array(z.enum(KINDS)).default([DEMO_JOB]) })

const failure = z.discriminatedUnion('reason', [
  // The demo's own fault: it is not a demo after all, or the player is not in it.
  z.object({ reason: z.enum(['not-a-demo', 'not-in-demo']) }),
  // Ours. `again` is false when another try cannot help.
  z.object({ reason: z.literal('broken'), error: z.string().max(4000).default(''), again: z.boolean().default(true) }),
])

/**
 * /worker: how the highlights engine works for the platform. It asks for a demo, says how far it is, and sends
 * back the match and each video as soon as it has it. Then the same demo comes back for the player's teammates.
 * Only this side of the server is for machines: the engine reaches out to it, so the computer it runs on needs no
 * open door. Its side is engine/platform_worker.py.
 */
export function workerRoutes({ config, intake, demos, teammates }: Services): Hono<Env> {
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
    const work = intake.claim(worker, kinds)
    if (!work) return c.body(null, 204)
    const { job, demo, player } = work
    const mates = job.kind === TEAM_JOB && demo.match_id ? teammates.of(demo.match_id) : undefined
    return c.json({
      id: job.id,
      kind: job.kind,
      lease: job.lease,
      heartbeatSec: HEARTBEAT_SEC,
      attempt: job.attempt,
      lastAttempt: job.attempt >= MAX_ATTEMPTS,
      gameId: demo.game_id,
      siteAddress,
      demo: { id: demo.id, fileName: demo.file_name, sizeBytes: demo.size_bytes, date: demo.file_date },
      player: { steamId: player.steam_id, name: player.name },
      mates: mates?.map(({ steam_id, name }) => ({ steamId: steam_id, name })),
      videos: intake.videosOf(demo),
    })
  })

  // Every other call is about one job, and only from whoever holds it now.
  const job = new Hono<Env>()
  const held = (c: Ctx) => intake.held(c.req.param('jobId') ?? '', c.req.header('x-lease') ?? '')
  /** The engine names a map the way the site does. */
  const opened = (facts: MatchFacts, { goOn, videos }: Opened) => {
    const game = gameOf(facts.gameId)
    return { goOn, videos, mapName: game?.mapName(game.mapId(facts.map)) ?? facts.map }
  }

  job.on(['GET', 'HEAD'], '/demo', (c) => sendFile(c, { path: demos.file(held(c).demo.id), type: 'application/octet-stream', cache: 'no-store' }))

  job.post('/progress', async (c) => {
    const { step: at } = await body(c, z.object({ step: step.optional() }))
    return c.json(intake.progress(held(c), at))
  })

  job.put('/match', async (c) => {
    const facts = await body(c, matchFacts)
    return c.json(opened(facts, intake.openMatch(held(c), facts)))
  })
  job.put('/players/:steamId/match', async (c) => {
    const facts = await body(c, matchFacts)
    return c.json(opened(facts, intake.openMateMatch(held(c), c.req.param('steamId'), facts)))
  })

  // The player's own videos, and in the same way those of a teammate.
  for (const whose of ['', '/players/:steamId']) {
    job.put(`${whose}/videos/:key/:part`, async (c: Ctx) => {
      const { steamId, key = '', part = '' } = c.req.param()
      if (!isPart(part)) throw notFound()
      const received = await intake.receive(held(c), steamId, key, part, bytes(c), { offset: numberIn(c, 'offset'), size: numberIn(c, 'size') })
      return c.json({ received })
    })
    job.post(`${whose}/videos/:key/ready`, async (c: Ctx) => {
      const { steamId, key = '' } = c.req.param()
      const { durationSec } = await body(c, z.object({ durationSec: z.number().positive().max(7200) }))
      intake.videoReady(held(c), steamId, key, durationSec)
      return c.body(null, 204)
    })
  }

  job.post('/done', async (c) => c.json(await intake.finish(held(c))))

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
