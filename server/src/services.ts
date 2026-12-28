import path from 'node:path'
import { getConnInfo } from '@hono/node-server/conninfo'
import { Sessions } from './auth/sessions.ts'
import { Steam, type SignIn } from './auth/steam.ts'
import { Community } from './community/community.ts'
import type { Config } from './config.ts'
import { DEMO_JOB, Demos } from './demos/demos.ts'
import { Hub } from './events/hub.ts'
import { Jobs } from './jobs/jobs.ts'
import { MINUTE, type Clock } from './lib/clock.ts'
import type { Ctx } from './lib/http.ts'
import { consoleLog, type Log } from './lib/log.ts'
import { RateLimit } from './lib/rateLimit.ts'
import { Matches } from './matches/matches.ts'
import { Stats } from './matches/stats.ts'
import { Players } from './players/players.ts'
import { openStore, type Store } from './store/database.ts'
import { MONTAGE_JOB, Montages } from './studio/montages.ts'
import { Candidates } from './team/candidates.ts'
import { Games } from './team/games.ts'
import { Rosters } from './team/rosters.ts'
import { TEAM_JOB, Teammates } from './team/teammates.ts'
import { Teams } from './team/teams.ts'
import { Videos } from './videos/videos.ts'
import { Viewers } from './videos/viewers.ts'
import { Intake } from './worker/intake.ts'
import { Line } from './worker/line.ts'

/** What a test replaces: the time, the outside world, the disk. */
export interface Outside {
  config: Config
  db?: Store
  clock?: Clock
  log?: Log
  signIn?: SignIn
}

export type Services = ReturnType<typeof createServices>

/** Every part of the server, put together once. A new part is made here and used by its own routes. */
export function createServices({
  config,
  db = openStore(path.join(config.dataDir, 'lenqj.db')),
  clock = () => new Date(),
  log = consoleLog,
  signIn = new Steam({ realm: config.publicUrl.origin, apiKey: config.steamApiKey }),
}: Outside) {
  const { dataDir } = config
  const hub = new Hub()
  const jobs = new Jobs(db, clock)
  const players = new Players(db, clock)
  const sessions = new Sessions(db, clock)
  const videos = new Videos({ db, clock, hub, dataDir })
  const viewers = new Viewers(db, clock)
  const matches = new Matches({ db, clock, hub, videos })
  const stats = new Stats(db, matches)
  const demos = new Demos({ db, clock, jobs, hub, matches, config })
  const teammates = new Teammates({ db, hub, players, matches, videos })
  const rosters = new Rosters({ db, clock, hub, players, videos })
  const montages = new Montages({ db, jobs, hub, videos, rosters, config })
  const teams = new Teams({ matches, videos, teammates, rosters, games: new Games({ clock, matches }), montages })
  const candidates = new Candidates({ clock, players, matches, videos, rosters, teammates })
  const intake = new Intake({ db, clock, jobs, hub, demos, players, matches, videos, teammates, rosters, config })
  const line = new Line({
    jobs,
    videos,
    clock,
    log,
    dataDir,
    // The engine takes them in this order. A montage is a matter of minutes, with its player watching.
    posts: [
      { kind: MONTAGE_JOB, trade: montages },
      { kind: DEMO_JOB, trade: intake },
      { kind: TEAM_JOB, trade: intake, makesWay: true },
    ],
  })
  const community = new Community({ db, clock, players, matches, videos, stats, teammates })
  const limits = {
    signIn: new RateLimit(clock, 30, 10 * MINUTE),
    write: new RateLimit(clock, 120, MINUTE),
    comment: new RateLimit(clock, 10, MINUTE),
    view: new RateLimit(clock, 240, MINUTE),
  }

  /** The address a request comes from, to tell visitors apart. */
  const visitor = (c: Ctx): string => {
    // Our own proxy adds the last one; anything before it is only what the visitor claims.
    const forwarded = config.trustProxy ? c.req.header('x-forwarded-for')?.split(',').at(-1)?.trim() : undefined
    if (forwarded) return forwarded
    try {
      return getConnInfo(c).remote.address ?? 'unknown'
    } catch {
      return 'unknown'
    }
  }

  /** The housekeeping that runs every minute. */
  const sweep = async () => {
    sessions.sweep()
    viewers.sweep()
    await demos.sweep()
    await line.sweep()
  }

  return {
    config,
    db,
    clock,
    log,
    hub,
    jobs,
    players,
    sessions,
    signIn,
    videos,
    viewers,
    matches,
    stats,
    demos,
    teammates,
    rosters,
    teams,
    candidates,
    montages,
    intake,
    line,
    community,
    limits,
    visitor,
    sweep,
  }
}
