import { autoPosts, destinations, platforms } from '../../../config/destinations'
import { count, duration } from '../../../domain/format'
import { mapName, matchTitle } from '../../../domain/library'
import type { PlatformId, PlatformLink, Post, PostStatus, PublicVideo, PublicVideoCard, VideoComment } from '../../../domain/sharing'
import type { Creator, DownloadTarget, Match, Play } from '../../../domain/types'
import type { SharingData } from '../../areas/sharing'
import type { SampleContext } from '../context'
import { SAMPLE_PAGE, SAMPLE_PLATFORMS, SAMPLE_POSTS, SAMPLE_PUBLIC_VIDEOS } from './sharingSeed'

/** Where an upload to another site starts, and how far each step of the pretend server takes it. */
const POST_START = 8
const POST_STEP = 14
const MONTAGE_PREFIX = 'mt-'

interface PublicState {
  views: number
  rep: number
  postedAt: string
  comments: VideoComment[]
}

interface PlatformState {
  status: PlatformLink['status']
  auto: Record<string, boolean>
}

const keyOf = (target: DownloadTarget) => `${target.kind}:${target.id}`

/**
 * The Sharing area's sample answers, kept in memory: a few of the sample player's videos are
 * public, YouTube is linked and one of its uploads failed. Uploads move one step at a time, and
 * hold still while the sample does.
 */
export function createSampleSharing(ctx: SampleContext): SharingData {
  const minutesAgo = (minutes: number) => new Date(ctx.startedAt - minutes * 60_000).toISOString()

  let page = { ...SAMPLE_PAGE }

  const publicVideos = new Map<string, PublicState>(
    SAMPLE_PUBLIC_VIDEOS.map((seed) => [
      seed.id,
      {
        views: seed.views,
        rep: seed.rep,
        postedAt: minutesAgo(seed.postedMinutesAgo),
        comments: seed.comments.map((comment, index) => ({
          id: `${seed.id}-c${index + 1}`,
          author: { name: comment.by, ...avatarOf(ctx, comment.by) },
          writtenAt: minutesAgo(comment.minutesAgo),
          text: comment.text,
        })),
      },
    ]),
  )
  const repGiven = new Set<string>()

  const platformStates = new Map<PlatformId, PlatformState>()
  for (const destination of platforms()) {
    const seed = SAMPLE_PLATFORMS.find((p) => p.platform === destination.id)
    const auto = Object.fromEntries(autoPosts.list().map((post) => [post.id, seed?.auto[post.id] ?? false]))
    platformStates.set(destination.id, { status: seed?.status ?? 'off', auto })
  }

  let postCount = 0
  let posts: Post[] = SAMPLE_POSTS.flatMap((seed) => {
    const match = ctx.library().matches.find((m) => m.id === seed.montageOf)
    if (!match?.montage) return []
    postCount += 1
    return [
      {
        id: `post-${postCount}`,
        platform: seed.platform,
        target: { kind: 'montage', id: match.montage.id },
        title: `${matchTitle(match)} montage`,
        picture: match.montage.picture,
        sentAt: minutesAgo(seed.sentMinutesAgo),
        status: seed.failed ? { kind: 'failed' } : { kind: 'live' },
      } satisfies Post,
    ]
  })

  // ---------------------------------------------------------------- the pretend server
  const timers = new Set<ReturnType<typeof setTimeout>>()
  let uploader: ReturnType<typeof setInterval> | undefined
  ctx.onDispose(() => {
    timers.forEach((timer) => clearTimeout(timer))
    timers.clear()
    if (uploader !== undefined) clearInterval(uploader)
  })

  const later = (run: () => void) => {
    const timer = setTimeout(() => {
      timers.delete(timer)
      run()
    }, ctx.tickMs)
    timers.add(timer)
  }

  const upload = () => {
    let moving = false
    posts = posts.map((post) => {
      if (post.status.kind !== 'posting') return post
      moving = true
      const progress = post.status.progress + POST_STEP
      const status: PostStatus = progress >= 100 ? { kind: 'live' } : { kind: 'posting', progress }
      return { ...post, status }
    })
    if (!posts.some((post) => post.status.kind === 'posting') && uploader !== undefined) {
      clearInterval(uploader)
      uploader = undefined
    }
    if (moving) ctx.emit('sharing')
  }

  const startUploads = () => {
    if (ctx.paused || uploader !== undefined) return
    uploader = setInterval(upload, Math.max(10, Math.round(ctx.tickMs / 5)))
  }

  // ---------------------------------------------------------------- the player's videos
  const findVideo = (id: string): { kind: 'play'; play: Play; match: Match | undefined } | { kind: 'montage'; match: Match } | undefined => {
    const library = ctx.library()
    if (id.startsWith(MONTAGE_PREFIX)) {
      const match = library.matches.find((m) => m.montage?.id === id)
      return match ? { kind: 'montage', match } : undefined
    }
    const play = library.plays[id]
    return play ? { kind: 'play', play, match: library.matches.find((m) => m.id === play.matchId) } : undefined
  }

  const owner = (): Creator => {
    const creator = ctx.community.creator(ctx.player.id)
    return creator ?? { id: ctx.player.id, name: ctx.player.name, ...(ctx.player.avatar ? { avatar: ctx.player.avatar } : {}), followers: 0, following: false }
  }

  const card = (id: string, state: PublicState): PublicVideoCard | undefined => {
    const video = findVideo(id)
    if (!video) return undefined
    if (video.kind === 'montage') {
      const montage = video.match.montage
      if (!montage) return undefined
      return { id, kind: 'montage', title: `${matchTitle(video.match)} montage`, picture: montage.picture, durationSec: montage.durationSec, views: state.views, postedAt: state.postedAt }
    }
    const { play } = video
    return { id, kind: 'play', title: play.title, picture: play.picture, durationSec: play.durationSec, views: state.views, postedAt: state.postedAt }
  }

  const meta = (id: string): string => {
    const video = findVideo(id)
    if (!video) return ''
    if (video.kind === 'montage') {
      const montage = video.match.montage
      return montage ? `Montage · ${count(montage.playIds.length, 'play', 'plays')} · ${duration(montage.durationSec)}` : ''
    }
    const { play } = video
    return `${mapName(play.gameId, play.mapId)}, round ${play.round} · ${play.weapon} · ${count(play.kills, 'kill', 'kills')}`
  }

  const publicCount = (kind: DownloadTarget['kind']) => [...publicVideos.keys()].filter((id) => findVideo(id)?.kind === kind).length

  const postStatusFor = (platform: PlatformId, target: DownloadTarget): PostStatus | undefined =>
    posts.find((post) => post.platform === platform && keyOf(post.target) === keyOf(target))?.status

  const platformState = (platform: PlatformId): PlatformState => {
    const state = platformStates.get(platform)
    if (!state) throw new Error(`There is no site "${platform}" to post to.`)
    return state
  }

  const requireOwn = (target: DownloadTarget) => {
    const video = findVideo(target.id)
    if (!video || video.kind !== target.kind) throw new Error('Only your own videos can be shared.')
  }

  return {
    getSettings() {
      const settings = {
        page: { ...page, followers: owner().followers, plays: publicCount('play'), montages: publicCount('montage') },
        platforms: platforms().map((destination) => {
          const state = platformState(destination.id)
          return {
            platform: destination.id,
            status: state.status,
            ...(state.status === 'linked' ? { account: ctx.player.name } : {}),
            auto: { ...state.auto },
          }
        }),
        posts: [...posts],
      }
      return Promise.resolve(settings)
    },

    setPageShows(part, shown) {
      page = part === 'stats' ? { ...page, showStats: shown } : { ...page, showTrust: shown }
      ctx.emit('sharing')
      return Promise.resolve()
    },

    linkPlatform(platform) {
      const state = platformState(platform)
      if (state.status === 'linked') return Promise.resolve()
      platformStates.set(platform, { ...state, status: 'signing-in' })
      ctx.emit('sharing')
      return new Promise<void>((resolve) => {
        later(() => {
          platformStates.set(platform, { ...platformState(platform), status: 'linked' })
          ctx.emit('sharing')
          resolve()
        })
      })
    },

    unlinkPlatform(platform) {
      platformStates.set(platform, { ...platformState(platform), status: 'off' })
      ctx.emit('sharing')
      return Promise.resolve()
    },

    setAutoPost(platform, post, on) {
      if (!autoPosts.has(post)) return Promise.reject(new Error(`There is no automatic post "${post}".`))
      const state = platformState(platform)
      platformStates.set(platform, { ...state, auto: { ...state.auto, [post]: on } })
      ctx.emit('sharing')
      return Promise.resolve()
    },

    retryPost(postId) {
      posts = posts.map((post) => (post.id === postId && post.status.kind === 'failed' ? { ...post, status: { kind: 'posting', progress: POST_START } } : post))
      ctx.emit('sharing')
      startUploads()
      return Promise.resolve()
    },

    getShare(target) {
      return Promise.resolve({
        target,
        platforms: platforms().map((destination) => {
          const state = platformState(destination.id)
          const post = postStatusFor(destination.id, target)
          return {
            platform: destination.id,
            status: state.status,
            ...(state.status === 'linked' ? { account: ctx.player.name } : {}),
            ...(post ? { post } : {}),
          }
        }),
      })
    },

    postTo(platform, target) {
      try {
        requireOwn(target)
      } catch (error) {
        return Promise.reject(error instanceof Error ? error : new Error(String(error)))
      }
      if (platformState(platform).status !== 'linked') return Promise.reject(new Error(`${destinations.get(platform).name} is not linked.`))
      const existing = postStatusFor(platform, target)
      if (existing && existing.kind !== 'failed') return Promise.resolve()
      const video = card(target.id, { views: 0, rep: 0, postedAt: new Date().toISOString(), comments: [] })
      if (!video) return Promise.reject(new Error('That video is gone.'))
      posts = posts.filter((post) => !(post.platform === platform && keyOf(post.target) === keyOf(target)))
      postCount += 1
      posts = [
        { id: `post-${postCount}`, platform, target, title: video.title, picture: video.picture, sentAt: new Date().toISOString(), status: { kind: 'posting', progress: POST_START } },
        ...posts,
      ]
      ctx.emit('sharing')
      startUploads()
      return Promise.resolve()
    },

    publish(target) {
      try {
        requireOwn(target)
      } catch (error) {
        return Promise.reject(error instanceof Error ? error : new Error(String(error)))
      }
      if (!publicVideos.has(target.id)) {
        publicVideos.set(target.id, { views: 0, rep: 0, postedAt: new Date().toISOString(), comments: [] })
        ctx.emit('sharing')
      }
      return Promise.resolve()
    },

    requestStory(target) {
      try {
        requireOwn(target)
      } catch (error) {
        return Promise.reject(error instanceof Error ? error : new Error(String(error)))
      }
      // There is no video behind sample content; a server adapter answers with a link.
      return Promise.resolve({ kind: 'sample' as const })
    },

    getPublicVideo(id) {
      const state = publicVideos.get(id)
      const summary = state && card(id, state)
      if (!state || !summary) return Promise.resolve(undefined)
      const who = owner()
      const signedIn = ctx.isSignedIn()
      const video: PublicVideo = {
        ...summary,
        meta: meta(id),
        rep: state.rep + (repGiven.has(id) ? 1 : 0),
        repGiven: signedIn && repGiven.has(id),
        owner: signedIn ? who : { ...who, following: false },
        comments: [...state.comments],
      }
      const more = [...publicVideos.entries()]
        .filter(([other]) => other !== id)
        .flatMap(([other, otherState]) => {
          const found = card(other, otherState)
          return found?.kind === 'play' ? [found] : []
        })
        .sort((a, b) => b.views - a.views)
        .slice(0, 5)
      return Promise.resolve({ video, more, mine: signedIn && who.id === ctx.player.id })
    },

    setRep(id, given) {
      if (!ctx.isSignedIn()) return Promise.reject(new Error('Sign in to give +rep.'))
      if (owner().id === ctx.player.id && publicVideos.has(id)) return Promise.reject(new Error('Your own videos take no +rep from you.'))
      if (given) repGiven.add(id)
      else repGiven.delete(id)
      ctx.emit('sharing')
      return Promise.resolve()
    },
  }
}

/** A commenter's portrait, when they are one of the community's creators. */
function avatarOf(ctx: SampleContext, name: string): { avatar?: NonNullable<Creator['avatar']> } {
  const creator = ctx.community.creators().find((c) => c.name === name)
  return creator?.avatar ? { avatar: creator.avatar } : {}
}
