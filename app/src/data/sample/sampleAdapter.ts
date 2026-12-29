import { gameForFile, games } from '../../config/games'
import { providers } from '../../config/providers'
import { mapPicture, matchTitle } from '../../domain/library'
import type {
  Clip,
  CommunityFeed,
  Creator,
  Demo,
  DemoStatus,
  Library,
  Match,
  Montage,
  Play,
  ProviderId,
  Session,
  Showcase,
  TrendingPeriod,
} from '../../domain/types'
import type { DataAdapter, Topic } from '../adapter'
import { Topics } from '../topics'
import {
  SAMPLE_CLIPS,
  SAMPLE_CREATORS,
  SAMPLE_PUBLIC,
  SAMPLE_DEMOS,
  SAMPLE_FEATURED_CREATORS,
  SAMPLE_FRAGMOVIES,
  SAMPLE_FRESH,
  SAMPLE_MATCHES,
  SAMPLE_PLAYER_ID,
  SAMPLE_PLAYS,
  SAMPLE_SHOWCASE_MATCH,
  SAMPLE_TRENDING,
} from './seed'
import { createSampleConnections } from './areas/connections'
import type { SampleConnectStart } from './areas/connectionsSeed'
import { createSamplePlan } from './areas/plan'
import { createSampleSharing } from './areas/sharing'
import { createSampleSocial } from './areas/social'
import { createSampleStats } from './areas/stats'
import { createSampleStudio } from './areas/studio'
import { createSampleTeam, type SampleTeamStart } from './areas/team'
import { createSampleComments } from './comments'
import type { SampleContext, SampleMontage, SamplePublicVideo } from './context'
import { cutPlays, hash } from './simulate'

export interface SampleAdapterOptions {
  /** Milliseconds between two steps of the pretend server. */
  tickMs?: number
  /** Hold every demo where it is: for screenshots and tests that look at one moment. */
  paused?: boolean
  /** Start signed in. Defaults to what `storage` remembers. */
  signedIn?: boolean
  /** Where the sign-in is remembered between visits; null remembers nothing. */
  storage?: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | null
  /** How Steam and FACEIT start: linked (the default), not linked, or needing a new code. */
  connect?: SampleConnectStart
  /** Before the player is in Late Round: without a team, or only asked in. */
  team?: SampleTeamStart
}

/**
 * The sample's settings from a page address, for screenshots: ?still holds every demo where it is,
 * ?connect=off or ?connect=needs-code starts linking there, ?team=none or ?team=invited starts before
 * the player has a team.
 */
export function sampleOptionsFrom(search: string): SampleAdapterOptions {
  const params = new URLSearchParams(search)
  const connect = params.get('connect')
  const team = params.get('team')
  return {
    paused: params.has('still'),
    ...(connect === 'off' || connect === 'needs-code' ? { connect } : {}),
    ...(team === 'none' || team === 'invited' ? { team } : {}),
  }
}

export interface SampleAdapter extends DataAdapter {
  /** Stops the pretend server. */
  dispose(): void
}

const GAME = 'cs2'
const SIGNED_IN_KEY = 'lenqj.sample.signed-in'
const UPLOAD_STEP = 0.06

/**
 * The platform's data from memory, with a pretend server that uploads, reads and cuts demos
 * step by step. It keeps the shapes a real server adapter must return.
 */
export function createSampleAdapter(options: SampleAdapterOptions = {}): SampleAdapter {
  const tickMs = options.tickMs ?? 1200
  const storage = options.storage === undefined ? safeLocalStorage() : options.storage
  const startedAt = Date.now()
  const minutesAgo = (minutes: number) => new Date(startedAt - minutes * 60_000).toISOString()

  const topics = new Topics()
  const emit = (...changed: Topic[]) => topics.emit(...changed)

  // ---------------------------------------------------------------- state
  let signedIn = options.signedIn ?? storage?.getItem(SIGNED_IN_KEY) === '1'

  const creators = new Map<string, Creator>(
    SAMPLE_CREATORS.map((c) => [c.id, { ...c, following: false } satisfies Creator]),
  )
  const player = { id: SAMPLE_PLAYER_ID, name: creators.get(SAMPLE_PLAYER_ID)?.name ?? SAMPLE_PLAYER_ID, avatar: creators.get(SAMPLE_PLAYER_ID)?.avatar }

  // What the player made public: My plays, Sharing and the player's page all read this.
  const posted = new Map<string, SamplePublicVideo>(
    SAMPLE_PUBLIC.map((seed) => [seed.id, { id: seed.id, views: seed.views, rep: seed.rep, postedAt: minutesAgo(seed.postedMinutesAgo) }]),
  )

  let plays: Record<string, Play> = Object.fromEntries(
    SAMPLE_PLAYS.map((p) => {
      const match = SAMPLE_MATCHES.find((m) => m.id === p.matchId)
      return [p.id, { ...p, gameId: GAME, mapId: match?.mapId ?? '' } satisfies Play]
    }),
  )

  let matches: Match[] = SAMPLE_MATCHES.map((m) => {
    const montage: Montage | undefined =
      m.montageSec && m.montagePicture
        ? { id: `mt-${m.id}`, matchId: m.id, durationSec: m.montageSec, playIds: m.playIds, posted: posted.has(`mt-${m.id}`), music: true, picture: m.montagePicture }
        : undefined
    const picture = m.picture ?? mapPicture(GAME, m.mapId)
    return {
      id: m.id,
      gameId: GAME,
      mapId: m.mapId,
      sourceId: m.sourceId,
      playedOn: m.playedOn,
      score: m.score,
      stats: m.stats,
      playIds: m.playIds,
      isNew: m.isNew,
      picture,
      ...(montage ? { montage } : {}),
      ...(m.uploadedBy ? { uploadedBy: m.uploadedBy } : {}),
    }
  })

  let demos: Demo[] = SAMPLE_DEMOS.map((d) => ({
    id: d.id,
    fileName: d.fileName,
    sizeBytes: d.sizeBytes,
    addedAt: minutesAgo(d.addedMinutesAgo),
    status: d.status,
    ...(d.match ? { match: d.match } : {}),
  }))

  const clipOf = (id: string): Clip => {
    const seed = SAMPLE_CLIPS.find((c) => c.id === id)
    if (!seed) throw new Error(`There is no sample clip "${id}".`)
    const creator = creators.get(seed.creatorId)
    if (!creator) throw new Error(`There is no sample creator "${seed.creatorId}".`)
    return {
      id: seed.id,
      kind: seed.kind,
      title: seed.title,
      creator,
      gameId: GAME,
      ...(seed.mapId ? { mapId: seed.mapId } : {}),
      views: seed.views,
      rep: seed.rep,
      durationSec: seed.durationSec,
      picture: seed.picture,
      postedAt: minutesAgo(seed.postedMinutesAgo),
    }
  }

  // ---------------------------------------------------------------- the pretend server
  let timer: ReturnType<typeof setInterval> | undefined
  let uploads = 0

  const updateDemo = (id: string, status: DemoStatus, extra: Partial<Demo> = {}) => {
    demos = demos.map((d) => (d.id === id ? { ...d, ...extra, status } : d))
  }

  const finish = (demo: Demo) => {
    const header = demo.match
    if (!header) return
    const cut = cutPlays(demo, header, games.get(header.gameId))
    plays = { ...plays, ...Object.fromEntries(cut.plays.map((p) => [p.id, p])) }
    matches = [cut.match, ...matches]
    demos = demos.filter((d) => d.id !== demo.id)
    emit('library')
  }

  const step = () => {
    let changed = false
    for (const demo of demos) {
      const { status } = demo
      if (status.kind === 'uploading') {
        changed = true
        const progress = Math.min(1, status.progress + UPLOAD_STEP)
        if (progress < 1) updateDemo(demo.id, { kind: 'uploading', progress })
        else {
          const match = demo.match ?? readHeader(demo)
          updateDemo(demo.id, startReading(match), { match })
        }
      } else if (status.kind === 'finding' && status.at) {
        changed = true
        const { round, rounds } = status.at
        if (round >= rounds) finish(demo)
        else updateDemo(demo.id, { kind: 'finding', at: { round: round + 1, rounds } })
      }
    }
    if (changed) emit('demos')
    if (!demos.some((d) => d.status.kind === 'uploading' || d.status.kind === 'finding')) stop()
  }

  const start = () => {
    if (options.paused || timer !== undefined) return
    timer = setInterval(step, tickMs)
  }
  const stop = () => {
    if (timer !== undefined) clearInterval(timer)
    timer = undefined
  }
  start()

  // ---------------------------------------------------------------- what the areas share
  const linked = new Set<ProviderId>(['steam', 'faceit'])
  const disposers: (() => void)[] = []
  const flagMontage = (id: string, value: boolean) => {
    matches = matches.map((m) => (m.montage?.id === id ? { ...m, montage: { ...m.montage, posted: value } } : m))
  }
  const publicVideos: SampleContext['publicVideos'] = {
    get: (id) => posted.get(id),
    list: () => [...posted.values()].sort((a, b) => b.postedAt.localeCompare(a.postedAt)),
    add(id) {
      if (posted.has(id)) return
      posted.set(id, { id, views: 0, rep: 0, postedAt: new Date().toISOString() })
      flagMontage(id, true)
      emit('library', 'studio', 'sharing', 'social')
    },
    remove(id) {
      if (!posted.delete(id)) return
      flagMontage(id, false)
      emit('library', 'studio', 'sharing', 'social')
    },
  }
  const studioMontages = new Map<string, SampleMontage>()
  const ctx: SampleContext = {
    emit,
    isSignedIn: () => signedIn,
    player,
    library: () => ({ matches, plays }),
    montages: () => [
      ...matches.flatMap((match) => (match.montage ? [{ ...match.montage, title: `${matchTitle(match)} montage`, gameId: match.gameId, mapId: match.mapId }] : [])),
      ...studioMontages.values(),
    ],
    studioMontages,
    community: {
      creator: (id) => creators.get(id),
      creators: () => [...creators.values()],
      clip: (id) => (SAMPLE_CLIPS.some((c) => c.id === id) ? clipOf(id) : undefined),
      clips: () => SAMPLE_CLIPS.map((c) => clipOf(c.id)),
    },
    publicVideos,
    comments: createSampleComments({ player, creator: (id) => creators.get(id), minutesAgo }),
    linked,
    startedAt,
    tickMs,
    paused: Boolean(options.paused),
    onDispose: (stopArea) => void disposers.push(stopArea),
  }

  // ---------------------------------------------------------------- answers
  const session = (): Session | null =>
    signedIn ? { player, linked: providers.list().flatMap((p) => (linked.has(p.id) ? [p.id] : [])) } : null
  const answer = <T>(value: T) => Promise.resolve(value)

  const sharing = createSampleSharing(ctx)

  return {
    subscribe: (topic, listener) => topics.subscribe(topic, listener),

    getSession: () => answer(session()),
    signIn() {
      signedIn = true
      storage?.setItem(SIGNED_IN_KEY, '1')
      emit('session', 'community')
      const s = session()
      return s ? answer(s) : Promise.reject(new Error('Signing in failed.'))
    },
    signOut() {
      signedIn = false
      storage?.removeItem(SIGNED_IN_KEY)
      emit('session', 'community')
      return answer(undefined)
    },

    getShowcase() {
      const match = matches.find((m) => m.id === SAMPLE_SHOWCASE_MATCH)
      if (!match) return answer(undefined)
      const showcase: Showcase = { player, match, plays: match.playIds.flatMap((id) => (plays[id] ? [plays[id]] : [])) }
      return answer(showcase)
    },

    getCommunity(period: TrendingPeriod) {
      const feed: CommunityFeed = {
        trending: SAMPLE_TRENDING[period].map(clipOf),
        fragmovies: SAMPLE_FRAGMOVIES.map(clipOf),
        fresh: SAMPLE_FRESH.map(clipOf),
        creators: SAMPLE_FEATURED_CREATORS.flatMap((id) => {
          const c = creators.get(id)
          return c ? [c] : []
        }),
      }
      return answer(feed)
    },

    setFollowing(creatorId, following) {
      const creator = creators.get(creatorId)
      if (!creator) return Promise.reject(new Error(`There is no creator "${creatorId}".`))
      if (!signedIn) return Promise.reject(new Error('Sign in to follow.'))
      const change = following === creator.following ? 0 : following ? 1 : -1
      creators.set(creatorId, { ...creator, following, followers: creator.followers + change })
      emit('community', 'social')
      return answer(undefined)
    },

    getLibrary() {
      if (!signedIn) return Promise.reject(new Error('Sign in to see your plays.'))
      const library: Library = { matches, plays }
      return answer(library)
    },

    markSeen(matchId) {
      if (matches.some((m) => m.id === matchId && m.isNew)) {
        matches = matches.map((m) => (m.id === matchId ? { ...m, isNew: false } : m))
        emit('library')
      }
      return answer(undefined)
    },

    requestDownload() {
      // There is no video behind sample content; a server adapter answers with a link.
      return answer({ kind: 'sample' as const })
    },

    // Nothing plays behind sample content, so nobody watched it either.
    countView: () => answer(undefined),

    getDemos: () => answer(demos),

    uploadDemo(file) {
      uploads += 1
      const demo: Demo = {
        id: `d-upload-${uploads}-${Date.now()}`,
        fileName: file.name,
        sizeBytes: file.size,
        addedAt: new Date().toISOString(),
        status: gameForFile(file.name) ? { kind: 'uploading', progress: 0 } : { kind: 'rejected', reason: 'not-a-demo' },
      }
      demos = [demo, ...demos]
      emit('demos')
      start()
      return answer(demo)
    },

    cancelDemo(id) {
      demos = demos.filter((d) => !(d.id === id && (d.status.kind === 'uploading' || d.status.kind === 'waiting')))
      emit('demos')
      return answer(undefined)
    },

    removeDemo(id) {
      demos = demos.filter((d) => d.id !== id)
      emit('demos')
      return answer(undefined)
    },

    retryDemo(id) {
      const demo = demos.find((d) => d.id === id && d.status.kind === 'failed')
      if (!demo) return Promise.reject(new Error('That demo has nothing to try again.'))
      const match = demo.match ?? readHeader(demo)
      updateDemo(id, startReading(match), { match })
      emit('demos')
      start()
      return answer(undefined)
    },

    stats: createSampleStats(ctx),
    ...createSampleTeam(ctx, options.team),
    studio: createSampleStudio(ctx),
    plan: createSamplePlan(ctx),
    connections: createSampleConnections(ctx, options.connect),
    sharing,
    // A visitor sees on a player's page only what the player chose to show (Sharing settings).
    social: createSampleSocial(ctx, { pageShows: async () => (await sharing.getSettings()).page }),

    dispose() {
      stop()
      for (const stopArea of disposers) stopArea()
    },
  }
}

/** Where the sample's matches are played. */
const SAMPLE_SOURCES: readonly string[] = ['premier', 'faceit', 'scrim']

/** What the pretend server "reads" from a demo it has received: the map from the file name when it says. */
function readHeader(demo: Demo): NonNullable<Demo['match']> {
  const game = gameForFile(demo.fileName) ?? games.get(GAME)
  const name = demo.fileName.toLowerCase()
  const seed = hash(demo.fileName)
  // Sample plays need the map's pictures and places, so it is one of the maps that have them.
  const maps = game.maps.list().filter((m) => m.pictures.length > 0 && m.spots.length > 0)
  const map = maps.find((m) => name.includes(m.id)) ?? maps[seed % maps.length]
  const sources = game.sources.list().filter((s) => SAMPLE_SOURCES.includes(s.id))
  const source = sources.find((s) => name.includes(s.id)) ?? sources[seed % sources.length]

  return {
    gameId: game.id,
    mapId: map?.id ?? '',
    sourceId: source?.id ?? '',
    score: { us: 13, them: 3 + (seed % 9) },
  }
}

/** The first step of reading a demo: round one of all the rounds it holds. */
function startReading(match: NonNullable<Demo['match']>): DemoStatus {
  return { kind: 'finding', at: { round: 1, rounds: match.score.us + match.score.them } }
}

function safeLocalStorage(): Storage | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage
  } catch {
    return null
  }
}
