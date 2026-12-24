import { count, known } from '../../domain/format'
import type { TeamPlay } from '../../domain/teammates'
import type { Picture, VideoFiles } from '../../domain/types'
import { playFacts } from '../../viewer/items'
import type { ViewerItem } from '../../viewer/types'

/**
 * Teammates' plays and team montages in the shared viewer. They open as videos the player may only
 * watch; the key says where they were opened from, so MateWatchActions and TeamWatchActions can show what
 * the player can do there: send a teammate their link, or sign in to keep the plays.
 */
export type WatchContext =
  /** A demo's team block in My plays. */
  | { kind: 'demo'; matchId: string }
  /** The team page. */
  | { kind: 'team' }
  /** A teammate's link to their plays. */
  | { kind: 'claim'; code: string }
  /** A team's invite. */
  | { kind: 'join'; code: string }

export type WatchRef =
  | { what: 'play'; context: WatchContext; playId: string }
  | { what: 'montage'; context: WatchContext; montageId: string }

const PREFIX = 'team'

function contextPart(context: WatchContext): string {
  switch (context.kind) {
    case 'demo':
      return `demo:${context.matchId}`
    case 'team':
      return 'team:-'
    case 'claim':
      return `claim:${context.code}`
    case 'join':
      return `join:${context.code}`
  }
}

/** "team:play:demo:vtg:h1". Ids hold no colons. */
export function watchKey(ref: WatchRef): string {
  const id = ref.what === 'play' ? ref.playId : ref.montageId
  return `${PREFIX}:${ref.what}:${contextPart(ref.context)}:${id}`
}

export function readWatchKey(key: string): WatchRef | undefined {
  const [prefix, what, kind, value, id] = key.split(':')
  if (prefix !== PREFIX || !kind || value === undefined || !id) return undefined
  let context: WatchContext
  if (kind === 'demo') context = { kind, matchId: value }
  else if (kind === 'team') context = { kind }
  else if (kind === 'claim' || kind === 'join') context = { kind, code: value }
  else return undefined
  if (what === 'play') return { what, context, playId: id }
  if (what === 'montage') return { what, context, montageId: id }
  return undefined
}

/** A play by someone else (or by a teammate on their own link page), to watch. */
export function watchPlayItem(play: TeamPlay, facts: readonly string[], context: WatchContext, avatar?: Picture): ViewerItem {
  return {
    key: watchKey({ what: 'play', context, playId: play.id }),
    title: play.title,
    picture: play.picture,
    video: play.video,
    durationSec: play.durationSec,
    band: { name: play.by, avatar, facts: playFacts(play) },
    facts,
    actions: { kind: 'watch' },
  }
}

interface MontageVideo {
  id: string
  title: string
  picture: Picture
  video?: VideoFiles | undefined
  durationSec: number
  playCount: number
  /** Who is on the band: the team's name, or the teammate's. */
  name: string
  avatar?: Picture | undefined
  /** How many players are in it; left out for one player's own montage. */
  players?: number
  /** Under the video: where it comes from. */
  facts: readonly string[]
}

/** A montage cut from the team's plays (or a teammate's own), to watch. */
export function watchMontageItem(video: MontageVideo, context: WatchContext): ViewerItem {
  return {
    key: watchKey({ what: 'montage', context, montageId: video.id }),
    title: video.title,
    picture: video.picture,
    video: video.video,
    durationSec: video.durationSec,
    band: {
      name: video.name,
      avatar: video.avatar,
      facts: known(count(video.playCount, 'play'), video.players !== undefined && count(video.players, 'player')),
    },
    facts: video.facts,
    actions: { kind: 'watch' },
  }
}
