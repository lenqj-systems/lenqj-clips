import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterEach } from 'vitest'
import { createApp } from '../src/app.ts'
import type { SignIn } from '../src/auth/steam.ts'
import { readConfig } from '../src/config.ts'
import type { MatchFacts } from '../src/games/facts.ts'
import { silentLog } from '../src/lib/log.ts'
import { createServices } from '../src/services.ts'
import type { Upload } from '../src/demos/demos.ts'
import { openStore } from '../src/store/database.ts'

/** The server with a disk of its own, a clock the test sets, and a stand-in for Steam. */

const TOKEN = 'a-worker-token-for-the-tests-0123456789'
const folders: string[] = []

afterEach(() => {
  for (const folder of folders.splice(0)) rmSync(folder, { recursive: true, force: true })
})

/** Signs in whoever the test says, the way Steam would. */
class PretendSteam implements SignIn {
  readonly names = new Map<string, string>()

  startUrl(returnTo: string): string {
    return `https://steam.test/?${new URLSearchParams({ returnTo })}`
  }

  verify(answer: URLSearchParams): Promise<{ steamId: string; nonce: string } | undefined> {
    const steamId = answer.get('steamId')
    return Promise.resolve(steamId ? { steamId, nonce: answer.get('nonce') ?? '' } : undefined)
  }

  profile(steamId: string) {
    const name = this.names.get(steamId)
    return Promise.resolve(name ? { name } : undefined)
  }
}

export type TestServer = ReturnType<typeof startServer>

export function startServer(env: Record<string, string> = {}) {
  const dataDir = mkdtempSync(path.join(tmpdir(), 'lenqj-'))
  folders.push(dataDir)
  const config = readConfig({ WORKER_TOKEN: TOKEN, DATA_DIR: dataDir, SITE_DIR: path.join(dataDir, 'site'), MIN_FREE_GB: '0', ...env }, dataDir)
  let now = new Date('2026-12-22T12:00:00.000Z')
  const steam = new PretendSteam()
  const services = createServices({ config, db: openStore(':memory:'), clock: () => new Date(now), log: silentLog, signIn: steam })
  const app = createApp(services)
  return {
    app,
    config,
    dataDir,
    services,
    steam,
    /** Moves the clock on. */
    pass: (ms: number) => {
      now = new Date(now.getTime() + ms)
    },
    browser: () => new Browser(app, config.publicUrl.origin, steam),
    worker: (token = TOKEN) => new Worker(app, token),
  }
}

type App = ReturnType<typeof createApp>

/** A browser on the site: it keeps cookies and names its origin, as real ones do. */
export class Browser {
  readonly cookies = new Map<string, string>()
  readonly #app: App
  readonly #origin: string
  readonly #steam: PretendSteam
  #nonce = 0

  constructor(app: App, origin: string, steam: PretendSteam) {
    this.#app = app
    this.#origin = origin
    this.#steam = steam
  }

  async send(method: string, address: string, body?: unknown, headers: Record<string, string> = {}): Promise<Response> {
    const isBytes = body instanceof Uint8Array
    const response = await this.#app.request(new URL(address, this.#origin), {
      method,
      headers: {
        cookie: [...this.cookies].map(([name, value]) => `${name}=${value}`).join('; '),
        ...(method === 'GET' ? {} : { origin: this.#origin }),
        ...(body === undefined || isBytes ? {} : { 'content-type': 'application/json' }),
        ...headers,
      },
      ...(body === undefined ? {} : { body: isBytes ? new Uint8Array(body) : JSON.stringify(body) }),
    })
    for (const cookie of response.headers.getSetCookie()) {
      const [, name = '', value = ''] = /^([^=]+)=([^;]*)/.exec(cookie) ?? []
      if (value && !/max-age=0/i.test(cookie)) this.cookies.set(name, value)
      else this.cookies.delete(name)
    }
    return response
  }

  async get<T>(address: string): Promise<T> {
    const response = await this.send('GET', address)
    if (!response.ok) throw new Error(`GET ${address}: ${response.status} ${await response.text()}`)
    return (await response.json()) as T
  }

  /** Signs in through the whole way: our page, Steam's, and back. */
  async signIn(steamId: string, name: string, next = '/plays'): Promise<Response> {
    this.#steam.names.set(steamId, name)
    return this.send('GET', await this.steamAnswer(steamId, next))
  }

  /** The address Steam would send the player back to. */
  async steamAnswer(steamId: string, next = '/plays'): Promise<string> {
    const start = await this.send('GET', `/auth/steam?${new URLSearchParams({ next })}`)
    const back = new URL(new URL(start.headers.get('location') ?? '').searchParams.get('returnTo') ?? '')
    back.searchParams.set('steamId', steamId)
    back.searchParams.set('nonce', `${steamId}-${(this.#nonce += 1)}`)
    return back.pathname + back.search
  }

  /** Uploads a demo whole. */
  async upload(file: Uint8Array, fileName = 'match.dem'): Promise<Upload> {
    const begun = (await (await this.send('POST', '/api/demos', { fileName, sizeBytes: file.length })).json()) as Upload
    if (begun.demo.status.kind !== 'uploading') return begun
    return (await (await this.send('PUT', `/api/demos/${begun.demo.id}/file?offset=0`, file)).json()) as Upload
  }
}

interface AnyJob {
  id: string
  kind: string
  lease: string
  attempt: number
  lastAttempt: boolean
  siteAddress?: string
  videos: { key: string; ready: boolean; parts: string[] }[]
}

/** A demo to turn into plays. */
export interface ClaimedJob extends AnyJob {
  demo: { id: string; fileName: string; sizeBytes: number; date: string }
  player: { steamId: string; name: string }
  mates?: { steamId: string; name: string }[]
}

/** Plays to join into one video. */
export interface ClaimedMontage extends AnyJob {
  montage: { id: string; title: string }
  plays: { id: string; durationSec: number; files: Record<string, number> }[]
}

/** The engine's side, saying what engine/platform_worker.py says. */
export class Worker {
  readonly #app: App
  readonly #token: string

  constructor(app: App, token: string) {
    this.#app = app
    this.#token = token
  }

  send(method: string, address: string, body?: unknown, lease = ''): Promise<Response> {
    const isBytes = body instanceof Uint8Array
    return Promise.resolve(
      this.#app.request(`/worker${address}`, {
        method,
        headers: { authorization: `Bearer ${this.#token}`, 'x-lease': lease, ...(isBytes ? {} : { 'content-type': 'application/json' }) },
        ...(body === undefined ? {} : { body: isBytes ? new Uint8Array(body) : JSON.stringify(body) }),
      }),
    )
  }

  /** The next job in line, or nothing. An engine that does not say which kinds it knows gets only demos. */
  async claim(kinds?: readonly string[]): Promise<ClaimedJob | undefined> {
    const response = await this.send('POST', '/jobs/claim', { worker: 'test-pc', kinds })
    return response.status === 204 ? undefined : ((await response.json()) as ClaimedJob)
  }

  /** The next montage a player put together. */
  async claimMontage(): Promise<ClaimedMontage> {
    const response = await this.send('POST', '/jobs/claim', { worker: 'test-pc', kinds: ['montage'] })
    if (response.status !== 200) throw new Error('there is no montage to claim')
    return (await response.json()) as ClaimedMontage
  }

  on(job: AnyJob, method: string, address: string, body?: unknown): Promise<Response> {
    return this.send(method, `/jobs/${job.id}${address}`, body, job.lease)
  }

  /** Sends one finished video: its files, then the word that it is whole. `whose` is '' or '/players/<Steam ID>'. */
  async video(job: AnyJob, key: string, durationSec = 12.4, whose = '', parts = ['wide', 'tall', 'poster']): Promise<Response> {
    for (const part of parts) {
      const bytes = Buffer.from(`${whose && `${whose} `}${key} ${part}`)
      await this.on(job, 'PUT', `${whose}/videos/${key}/${part}?offset=0&size=${bytes.length}`, bytes)
    }
    return this.on(job, 'POST', `${whose}/videos/${key}/ready`, { durationSec })
  }

  /** Does the whole job: the match, its plays, the montage. */
  async work(job: ClaimedJob, facts: MatchFacts): Promise<void> {
    await this.on(job, 'PUT', '/match', facts)
    for (const { key } of facts.plays) await this.video(job, key)
    if (facts.plays.length > 0) await this.video(job, 'montage', 101)
    await this.on(job, 'POST', '/done')
  }

  /** Joins a montage's plays. It has its picture already. */
  async join(job: ClaimedMontage, durationSec = 42.6): Promise<Response> {
    const response = await this.video(job, 'mix', durationSec, '', ['wide', 'tall'])
    await this.on(job, 'POST', '/done')
    return response
  }

  /** Does a whole team job: each teammate's match with their plays (none when left out), then the team montage. */
  async teamWork(job: ClaimedJob, match: MatchFacts, playsBy: Readonly<Record<string, MatchFacts['plays']>>): Promise<void> {
    for (const { steamId } of job.mates ?? []) await this.mate(job, steamId, { ...match, plays: playsBy[steamId] ?? [] })
    if (job.videos.some((video) => video.key === 'team' && !video.ready)) await this.video(job, 'team', 128.4)
    await this.on(job, 'POST', '/done')
  }

  /** A teammate's side of the match, whole: what they are missing of their plays and the montage. */
  async mate(job: ClaimedJob, steamId: string, facts: MatchFacts): Promise<{ goOn: boolean }> {
    const whose = `/players/${steamId}`
    const answer = (await (await this.on(job, 'PUT', `${whose}/match`, facts)).json()) as { goOn: boolean; videos: ClaimedJob['videos'] }
    if (answer.goOn) for (const { key, ready } of answer.videos) if (!ready) await this.video(job, key, key === 'montage' ? 45 : 12.4, whose)
    return answer
  }
}

/** Someone who signed in on a browser of their own. */
export async function signedIn(server: TestServer, steamId: string, name: string): Promise<Browser> {
  const browser = server.browser()
  await browser.signIn(steamId, name)
  return browser
}

/** The next job in line for an engine that knows these kinds. */
export async function claimed(server: TestServer, kinds?: readonly string[]): Promise<ClaimedJob> {
  const job = await server.worker().claim(kinds)
  if (!job) throw new Error('there is no job to claim')
  return job
}

/** Changes, by topic, that reach a player's open page from here on. */
export function heard(server: TestServer, steamId: string): string[] {
  const topics: string[] = []
  server.services.hub.listen(server.services.players.bySteamId(steamId)?.id ?? '', (said) => topics.push(...said))
  return topics
}

/** What the site answers to someone who opens this address. */
export const status = async (browser: Browser, address: string) => (await browser.send('GET', address)).status

export const FROSTBYTE = '76561198000000001'
export const ZYR0 = '76561198000000002'
export const MIHU = '76561198000000003'
export const KAPA = '76561198000000004'
export const D4N = '76561198000000005'

let made = 0

/** A file that looks like a CS2 demo, different every time. */
export function demoFile(size = 200): Buffer {
  made += 1
  return Buffer.concat([Buffer.from('PBDEMS2\0'), Buffer.from(String(made).padStart(8, '0')), Buffer.alloc(size - 16, 7)])
}

const KILL = { weapon: 'AK-47', weaponType: 'rifle', headshot: false, wallbang: false, noScope: false, throughSmoke: false }

/** Someone's line on the scoreboard. */
export function row(steamId: string, name: string, kills: number, deaths: number): MatchFacts['team'][number] {
  return { steamId, name, kills, deaths, assists: 4, headshotKills: Math.floor(kills / 2), adr: 88.6, kast: 74.4, rating: 1.234 }
}

/** A play as the engine tells it: `kills` with the AK-47 in this round. */
export function play(round: number, kills = 3): MatchFacts['plays'][number] {
  const label = kills === 5 ? 'ace' : `${kills}k`
  return { key: `r${String(round).padStart(2, '0')}_${label}`, round, labels: [label], durationSec: 4 * kills, kills: Array.from({ length: kills }, () => KILL) }
}

/** What the engine says about a match: Inferno 13–7, with an ace and a 3K. */
export function facts(change: Partial<MatchFacts> = {}): MatchFacts {
  made += 1
  return {
    gameId: 'cs2',
    checksum: `sum-${made}`,
    map: 'de_inferno',
    source: 'valve',
    mode: 'premier',
    playedOn: '2026-12-20T19:30:00.000Z',
    score: { us: 13, them: 7 },
    rounds: Array.from({ length: 20 }, (_, index) => ({ won: index < 13, kills: index % 3 })),
    team: [row(ZYR0, 'zyr0', 15, 14), row(FROSTBYTE, 'frostbyte', 24, 12)],
    opponents: [row('76561198000000009', 'vortex', 18, 16)],
    weapons: [
      { weapon: 'AK-47', kills: 14 },
      { weapon: 'M4A1', kills: 10 },
    ],
    plays: [
      { key: 'r04_3k', round: 4, labels: ['3k'], durationSec: 10, kills: [KILL, KILL, KILL] },
      { key: 'r12_ace', round: 12, labels: ['ace'], durationSec: 21, kills: [KILL, KILL, KILL, KILL, KILL] },
    ],
    ...change,
  }
}

/** A signed-in player with one processed match in their library. */
export async function playerWithMatch(server: TestServer, steamId = FROSTBYTE, name = 'frostbyte', change: Partial<MatchFacts> = {}) {
  const browser = server.browser()
  await browser.signIn(steamId, name)
  await browser.upload(demoFile())
  const worker = server.worker()
  const job = await worker.claim()
  if (!job) throw new Error('there is no job to claim')
  const team = change.team ?? [row(steamId, name, 24, 12), row('76561198000000008', 'mihu', 15, 14)]
  await worker.work(job, facts({ ...change, team }))
  const { matches, plays } = await browser.get<{ matches: { id: string; playIds: string[]; montage: { id: string } }[]; plays: Record<string, { title: string }> }>('/api/library')
  const match = matches[0]
  if (!match) throw new Error('the match is not in the library')
  return { browser, match, plays }
}
