import { ago, count, known, views } from '../domain/format'
import { mapName, matchFacts, matchTitle, roundFacts } from '../domain/library'
import type { OwnMontage } from '../domain/studio'
import type { Clip, Match, Play, Player, PublicMatch } from '../domain/types'
import type { ViewerActions, ViewerItem } from './types'

/** "5 kills in 21 seconds", or "1 kill". */
export function killLine(play: Pick<Play, 'kills' | 'durationSec'>): string {
  const kills = count(play.kills, 'kill', 'kills')
  return play.kills > 1 ? `${kills} in ${play.durationSec} seconds` : kills
}

/** What the band says of a play: "Round 17", "AK-47" and "5 kills in 21 seconds". */
export function playFacts(play: Pick<Play, 'round' | 'weapon' | 'title' | 'kills' | 'durationSec'>): string[] {
  return [...roundFacts(play), killLine(play)]
}

/** One of the player's own plays. For someone else's, the caller says what can be done with it. */
export function playItem(play: Play, match: PublicMatch | undefined, player: Player, actions?: ViewerActions): ViewerItem {
  return {
    key: `play:${play.id}`,
    title: play.title,
    picture: play.picture,
    video: play.video,
    durationSec: play.durationSec,
    band: { name: player.name, avatar: player.avatar, facts: playFacts(play) },
    facts: match ? matchFacts(match) : [mapName(play.gameId, play.mapId)],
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
    band: { name: player.name, avatar: player.avatar, facts: ['Montage', count(montage.playIds.length, 'play')] },
    facts: matchFacts(match),
    actions: { kind: 'own', download: { kind: 'montage', id: montage.id } },
  }
}

/** A montage the player put together in Studio. */
export function ownMontageItem(montage: OwnMontage, player: Player, now = Date.now()): ViewerItem {
  const { id, title, picture, durationSec, playIds, madeAt, status } = montage
  return {
    key: `montage:${id}`,
    title,
    picture,
    video: status.kind === 'ready' ? status.video : undefined,
    durationSec,
    band: { name: player.name, avatar: player.avatar, facts: ['Montage', count(playIds.length, 'play')] },
    facts: [ago(madeAt, now)],
    actions: { kind: 'own', download: { kind: 'montage', id } },
  }
}

/** A clip's map, unless its title names it: "1v5 on Nuke" does not say it twice. */
export function place(clip: Pick<Clip, 'gameId' | 'mapId' | 'title'>): string | undefined {
  const map = clip.mapId ? mapName(clip.gameId, clip.mapId) : undefined
  return map && !clip.title.includes(map) ? map : undefined
}

/** "2.4M views" and "Nuke". */
export function clipFacts(clip: Clip): string[] {
  return known(views(clip.views), place(clip))
}

/** What stands under the cards of one row: its figure and the map, which every card shows or none does. */
export function rowFacts(clips: readonly Clip[], figure: (clip: Clip) => string): (clip: Clip) => string[] {
  const places = clips.every((clip) => place(clip))
  return (clip) => known(figure(clip), places ? place(clip) : undefined)
}

export function clipItem(clip: Clip, now = Date.now()): ViewerItem {
  return {
    key: `clip:${clip.id}`,
    title: clip.title,
    picture: clip.picture,
    video: clip.video,
    durationSec: clip.durationSec,
    band: { name: clip.creator.name, avatar: clip.creator.avatar, facts: known(place(clip)) },
    facts: [views(clip.views), ago(clip.postedAt, now)],
    actions: { kind: 'community', creator: clip.creator, clipId: clip.id },
  }
}
