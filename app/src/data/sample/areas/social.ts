import { mapName, matchTitle } from '../../../domain/library'
import type { Challenge, ClipThread, Comment, CreatorPage, Person, PublicProfile, SearchResults, WeekTop, Win } from '../../../domain/social'
import type { Clip, Match, Play, PlayKindId } from '../../../domain/types'
import type { PageSettings } from '../../../domain/sharing'
import type { TrustLevel } from '../../../domain/stats'
import type { SocialData } from '../../areas/social'
import type { SampleContext } from '../context'
import type { SeedClip } from '../seedTypes'
import {
  CHALLENGE,
  LAST_WEEK,
  POSTED_MONTAGES,
  POSTED_PLAYS,
  PROFILE_STATS,
  SOCIAL_CLIPS,
  SOCIAL_COMMENTS,
  SOCIAL_PEOPLE,
  SOCIAL_WINS,
  WEEK,
} from './socialSeed'
import { SAMPLE_PAGE } from './sharingSeed'

/** The sample's community is CS2's; a second game brings its own seed. */
const GAME = 'cs2'
/** A video at least this long is a video on a public page, not a clip. */
const VIDEO_SEC = 60
const MORE = 5
const TOP_ENTRIES = 6
const MAX_COMMENT = 500
/** The sample player's trust, as the Stats area estimates it from their demos. */
const PROFILE_TRUST: TrustLevel = 'good'

interface Posted {
  views: number
  rep: number
  postedAt: string
}

/** What the player's page shows beside their posts, as they chose on /settings/sharing. */
export type PageShows = Pick<PageSettings, 'showStats' | 'showTrust'>

export interface SampleSocialOptions {
  /** The player's choice; the adapter passes the Sharing area's. Until then, its first settings. */
  pageShows?: () => Promise<PageShows>
}

/**
 * The Community area's sample answers, kept in memory: +rep, comments, the challenge entry and what
 * the player posted. It reads the core (people, clips, the player's plays) through the context only.
 */
export function createSampleSocial(ctx: SampleContext, { pageShows = () => Promise.resolve(SAMPLE_PAGE) }: SampleSocialOptions = {}): SocialData {
  const at = (minutesAgo: number) => new Date(ctx.startedAt - minutesAgo * 60_000).toISOString()
  const answer = <T>(value: T) => Promise.resolve(value)
  const refuse = (reason: string) => Promise.reject(new Error(reason))
  const me = () => ctx.player.id

  // ---------------------------------------------------------------- state
  const given = new Set<string>()
  const said = new Map<string, Comment[]>()
  let comments = 0
  let entered: string | undefined
  const postedPlays = new Map<string, Posted>(
    POSTED_PLAYS.map((p) => [p.playId, { views: p.views, rep: p.rep, postedAt: at(p.postedMinutesAgo) }]),
  )
  const montageStats = new Map<string, Posted>(
    POSTED_MONTAGES.map((m) => [m.montageId, { views: m.views, rep: m.rep, postedAt: at(m.postedMinutesAgo) }]),
  )
  /** When a montage the seed does not know was first seen posted. */
  const montageSeen = new Map<string, string>()

  // ---------------------------------------------------------------- people and clips
  const others = new Map<string, Person>(SOCIAL_PEOPLE.map((p) => [p.id, { ...p, following: false }]))
  const person = (id: string): Person | undefined => ctx.community.creator(id) ?? others.get(id)
  const people = (): Person[] => [...ctx.community.creators(), ...others.values()]

  const withRep = (clip: Clip): Clip => (given.has(clip.id) ? { ...clip, rep: clip.rep + 1 } : clip)

  const seedClip = (seed: SeedClip): Clip | undefined => {
    const creator = person(seed.creatorId)
    if (!creator) return undefined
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
      postedAt: at(seed.postedMinutesAgo),
    }
  }

  /** The player's posted plays, as the community sees them. */
  const playClips = (): Clip[] => {
    const creator = person(me())
    if (!creator) return []
    const { plays } = ctx.library()
    return [...postedPlays].flatMap(([playId, posted]) => {
      const play = plays[playId]
      if (!play) return []
      const clip: Clip = {
        id: play.id,
        kind: 'clip',
        title: play.title,
        creator,
        gameId: play.gameId,
        mapId: play.mapId,
        views: posted.views,
        rep: posted.rep,
        durationSec: play.durationSec,
        picture: play.picture,
        postedAt: posted.postedAt,
      }
      return [clip]
    })
  }

  /** The player's montages posted from My plays. */
  const montageClips = (): Clip[] => {
    const creator = person(me())
    if (!creator) return []
    return ctx.library().matches.flatMap((match: Match) => {
      const montage = match.montage
      if (!montage?.posted) return []
      const seen = montageSeen.get(montage.id) ?? new Date().toISOString()
      montageSeen.set(montage.id, seen)
      const stats = montageStats.get(montage.id) ?? { views: 0, rep: 0, postedAt: seen }
      const clip: Clip = {
        id: montage.id,
        kind: 'clip',
        title: `${matchTitle(match)} montage`,
        creator,
        gameId: match.gameId,
        mapId: match.mapId,
        views: stats.views,
        rep: stats.rep,
        durationSec: montage.durationSec,
        picture: montage.picture,
        postedAt: stats.postedAt,
      }
      return [clip]
    })
  }

  /** Every public clip: the feed's, the rest of the community's and the player's own. */
  const allClips = (): Clip[] => {
    const seen = new Set<string>()
    const out: Clip[] = []
    const add = (clip: Clip | undefined) => {
      if (!clip || seen.has(clip.id)) return
      seen.add(clip.id)
      out.push(withRep(clip))
    }
    ctx.community.clips().forEach(add)
    SOCIAL_CLIPS.forEach((seed) => add(seedClip(seed)))
    playClips().forEach(add)
    montageClips().forEach(add)
    return out
  }

  const clipById = (id: string): Clip | undefined => allClips().find((clip) => clip.id === id)
  const newestFirst = (a: Clip, b: Clip) => Date.parse(b.postedAt) - Date.parse(a.postedAt)
  const mostRep = (a: Clip, b: Clip) => b.rep - a.rep
  const isVideo = (clip: Clip) => clip.kind === 'fragmovie' || clip.durationSec >= VIDEO_SEC

  const commentsOn = (clipId: string): Comment[] => {
    const seeded = (SOCIAL_COMMENTS[clipId] ?? [])
      .map((seed, index) => {
        const author = person(seed.by)
        if (!author) return undefined
        const comment: Comment = {
          id: `${clipId}-c${index}`,
          author: { id: author.id, name: author.name, ...(author.avatar ? { avatar: author.avatar } : {}) },
          text: seed.text,
          postedAt: at(seed.minutesAgo),
        }
        return comment
      })
      .filter((comment) => comment !== undefined)
    return [...(said.get(clipId) ?? []), ...seeded]
  }

  /** A person's clips and videos: for the player, what they posted from their demos. */
  const pageOf = (id: string) => {
    const mine = id === me()
    const clips = mine ? playClips().map(withRep) : allClips().filter((clip) => clip.creator.id === id && !isVideo(clip))
    const videos = mine ? montageClips().map(withRep) : allClips().filter((clip) => clip.creator.id === id && isVideo(clip))
    return { clips: clips.sort(newestFirst), videos: videos.sort(newestFirst) }
  }

  /** The player's plays that fit the challenge, in the order of their matches. */
  const fits = (): Play[] => {
    if (!ctx.isSignedIn()) return []
    const { matches, plays } = ctx.library()
    return matches.flatMap((match) =>
      match.playIds.flatMap((id) => {
        const play = plays[id]
        return play?.kinds.includes(CHALLENGE.playKind) ? [play] : []
      }),
    )
  }

  /** Posts one of the player's plays to the community, if it is not posted yet. */
  const post = (playId: string) => {
    if (!postedPlays.has(playId)) postedPlays.set(playId, { views: 0, rep: 0, postedAt: new Date().toISOString() })
  }

  // ---------------------------------------------------------------- answers
  return {
    getWeek() {
      const { plays } = ctx.library()
      // The seed lists the week's clips; a play the player posts from now on (entering a challenge) joins them.
      const kindsOf = (clip: Clip): readonly PlayKindId[] | undefined =>
        WEEK[clip.id] ?? (clip.creator.id === me() && Date.parse(clip.postedAt) >= ctx.startedAt ? plays[clip.id]?.kinds : undefined)
      const clips = allClips()
        .flatMap((clip) => {
          const kinds = kindsOf(clip)
          return kinds ? [{ clip, kinds }] : []
        })
        .sort((a, b) => mostRep(a.clip, b.clip))
      const lastWeek = LAST_WEEK.flatMap((win) => {
        const clip = clipById(win.clipId)
        return clip ? [{ playKind: win.playKind, clip }] : []
      })
      const week: WeekTop = { clips, lastWeek }
      return answer(week)
    },

    getChallenge() {
      const winner = person(CHALLENGE.last.winnerId)
      const lastClip = clipById(CHALLENGE.last.clipId)
      if (!winner || !lastClip) return refuse('The last challenge is missing.')
      const rivals = CHALLENGE.entryIds.flatMap((id) => {
        const clip = clipById(id)
        return clip ? [clip] : []
      })
      const mine = entered ? clipById(entered) : undefined
      const top = [...(mine ? [mine] : []), ...rivals.sort(mostRep)].slice(0, TOP_ENTRIES)
      const challenge: Challenge = {
        id: CHALLENGE.id,
        gameId: GAME,
        title: CHALLENGE.title,
        rule: CHALLENGE.rule,
        playKind: CHALLENGE.playKind,
        endsAt: new Date(ctx.startedAt + CHALLENGE.endsInMinutes * 60_000).toISOString(),
        entries: CHALLENGE.entries + (entered ? 1 : 0),
        top,
        ...(entered && ctx.isSignedIn() ? { entered: { playId: entered } } : {}),
        fits: fits(),
        last: { title: CHALLENGE.last.title, winner, clip: lastClip },
      }
      return answer(challenge)
    },

    enterChallenge(challengeId, playId) {
      if (!ctx.isSignedIn()) return refuse('Sign in to enter.')
      if (challengeId !== CHALLENGE.id) return refuse(`There is no challenge "${challengeId}".`)
      if (!fits().some((play) => play.id === playId)) return refuse('That play does not fit the challenge.')
      post(playId)
      entered = playId
      ctx.emit('social')
      return answer(undefined)
    },

    getClip(clipId) {
      const clip = clipById(clipId)
      if (!clip) return answer(undefined)
      const more = allClips()
        .filter((other) => other.creator.id === clip.creator.id && other.id !== clip.id)
        .sort(newestFirst)
        .slice(0, MORE)
      const thread: ClipThread = { clip, repGiven: given.has(clipId), comments: commentsOn(clipId), more }
      return answer(thread)
    },

    setRep(clipId, on) {
      if (!ctx.isSignedIn()) return refuse('Sign in to give +rep.')
      const clip = clipById(clipId)
      if (!clip) return refuse(`There is no clip "${clipId}".`)
      if (clip.creator.id === me()) return refuse('+rep is for other people’s clips.')
      if (on) given.add(clipId)
      else given.delete(clipId)
      ctx.emit('social')
      return answer(undefined)
    },

    addComment(clipId, text) {
      if (!ctx.isSignedIn()) return refuse('Sign in to comment.')
      const words = text.trim()
      if (!words) return refuse('Write something first.')
      if (words.length > MAX_COMMENT) return refuse(`Keep it under ${MAX_COMMENT} characters.`)
      if (!clipById(clipId)) return refuse(`There is no clip "${clipId}".`)
      const author = person(me())
      if (!author) return refuse('The player is missing.')
      comments += 1
      const comment: Comment = {
        id: `${clipId}-mine-${comments}`,
        author: { id: author.id, name: author.name, ...(author.avatar ? { avatar: author.avatar } : {}) },
        text: words,
        postedAt: new Date().toISOString(),
      }
      said.set(clipId, [comment, ...(said.get(clipId) ?? [])])
      ctx.emit('social')
      return answer(comment)
    },

    getCreator(creatorId) {
      const creator = person(creatorId)
      if (!creator) return answer(undefined)
      const wins = (SOCIAL_WINS[creator.id] ?? []).map((win): Win => (win.kind === 'week' ? { ...win, gameId: GAME } : win))
      const page: CreatorPage = { creator, wins, ...pageOf(creator.id) }
      return answer(page)
    },

    async getProfile(handle) {
      const player = person(handle.toLowerCase())
      if (!player) return undefined
      const { clips, videos } = pageOf(player.id)
      const profile: PublicProfile = { player, plays: clips, montages: videos }
      // Only the sample player has stats. They see all of their own; a visitor sees what they chose to show.
      if (player.id !== me()) return profile
      const shows = ctx.isSignedIn() ? { showStats: true, showTrust: true } : await pageShows()
      return {
        ...profile,
        ...(shows.showStats ? { stats: { ...PROFILE_STATS } } : {}),
        ...(shows.showTrust ? { trust: PROFILE_TRUST } : {}),
      }
    },

    search(query) {
      const words = query.trim().toLowerCase()
      if (!words) return answer({ query, people: [], clips: [] } satisfies SearchResults)
      const has = (text: string) => text.toLowerCase().includes(words)
      const clips = allClips()
        .filter((clip) => has(clip.title) || has(clip.creator.name) || (clip.mapId ? has(mapName(clip.gameId, clip.mapId)) : false))
        .sort((a, b) => b.views - a.views)
      const found = people()
        .filter((p) => has(p.name))
        .sort((a, b) => b.followers - a.followers)
      const results: SearchResults = { query, people: found, clips }
      return answer(results)
    },
  }
}
