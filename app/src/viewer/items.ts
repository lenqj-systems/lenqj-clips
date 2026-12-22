import { ago, count, dots, duration, shortDate, views } from '../domain/format'
import { mapName, matchTitle, sourceName } from '../domain/library'
import type { Clip, Match, Play, Player, PublicMatch } from '../domain/types'
import type { ViewerActions, ViewerItem } from './types'

/** "5 kills in 21 seconds", or "1 kill". */
export function killLine(play: Pick<Play, 'kills' | 'durationSec'>): string {
  const kills = count(play.kills, 'kill', 'kills')
  return play.kills > 1 ? `${kills} in ${play.durationSec} seconds` : kills
}

/** "Inferno 13–7 · FACEIT · 5 Dec". */
export function matchLine(match: PublicMatch): string {
  return dots(matchTitle(match), sourceName(match.gameId, match.sourceId), shortDate(match.playedOn))
}

/** One of the player's own plays. For someone else's, the caller says what can be done with it. */
export function playItem(play: Play, match: PublicMatch | undefined, player: Player, actions?: ViewerActions): ViewerItem {
  return {
    key: `play:${play.id}`,
    title: play.title,
    picture: play.picture,
    video: play.video,
    durationSec: play.durationSec,
    band: {
      name: player.name,
      avatar: player.avatar,
      meta: dots(`${mapName(play.gameId, play.mapId)}, round ${play.round}`, play.weapon, killLine(play)),
    },
    line: match ? matchLine(match) : mapName(play.gameId, play.mapId),
    actions: actions ?? { kind: 'own', download: { kind: 'play', id: play.id } },
  }
}

export function montageItem(match: Match, player: Player): ViewerItem | undefined {
  const montage = match.montage
  if (!montage) return undefined
  return {
    key: `montage:${montage.id}`,
    title: matchTitle(match),
    picture: montage.picture,
    video: montage.video,
    durationSec: montage.durationSec,
    band: {
      name: player.name,
      avatar: player.avatar,
      meta: dots('Montage', count(montage.playIds.length, 'play'), duration(montage.durationSec)),
    },
    line: matchLine(match),
    actions: {
      kind: 'own',
      download: { kind: 'montage', id: montage.id },
      montage: { id: montage.id, posted: montage.posted },
    },
  }
}

/** "2.4M views · Nuke", or "Fragmovie · 3.4M views". */
export function clipLine(clip: Clip): string {
  if (clip.kind === 'fragmovie') return dots('Fragmovie', views(clip.views))
  return dots(views(clip.views), clip.mapId && mapName(clip.gameId, clip.mapId))
}

export function clipItem(clip: Clip, now = Date.now()): ViewerItem {
  return {
    key: `clip:${clip.id}`,
    title: clip.title,
    picture: clip.picture,
    video: clip.video,
    durationSec: clip.durationSec,
    band: { name: clip.creator.name, avatar: clip.creator.avatar, meta: clipLine(clip) },
    line: dots(clipLine(clip), ago(clip.postedAt, now)),
    actions: { kind: 'community', creator: clip.creator, clipId: clip.id },
  }
}
