import { useCallback } from 'react'
import { useSessionState } from '../../../app/session'
import { useLibrary } from '../../../data/hooks'
import type { Clip, Library, Player } from '../../../domain/types'
import { useNow } from '../../../ui/useNow'
import { useViewer } from '../../../viewer/context'
import { clipItem, montageItem, playItem } from '../../../viewer/items'
import type { ViewerItem } from '../../../viewer/types'

/** The id of the community clip a viewer item shows, if it shows one. */
export function clipIdOf(item: ViewerItem): string | undefined {
  return item.actions.kind === 'community' && item.key.startsWith('clip:') ? item.key.slice('clip:'.length) : undefined
}

/**
 * A clip as the viewer shows it: the player's own posted play or montage opens as theirs (Download, Share),
 * anyone else's as a community clip (Follow, +rep, comments).
 */
export function itemFor(clip: Clip, now: number, player?: Player, library?: Library): ViewerItem {
  if (player && library && clip.creator.id === player.id) {
    const play = library.plays[clip.id]
    if (play) return playItem(play, library.matches.find((match) => match.id === play.matchId), player)
    const match = library.matches.find((candidate) => candidate.montage?.id === clip.id)
    const montage = match && montageItem(match, player)
    if (montage) return montage
  }
  return clipItem(clip, now)
}

/** Opens a list of clips in the viewer at one of them; the arrows move through the rest. */
export function useOpenClips() {
  const viewer = useViewer()
  const { session } = useSessionState()
  const { data: library } = useLibrary()
  const now = useNow()
  const player = session?.player
  return useCallback(
    (clips: readonly Clip[], index: number) => {
      viewer.open(
        clips.map((clip) => itemFor(clip, now, player, session ? library : undefined)),
        index,
      )
    },
    [viewer, now, player, session, library],
  )
}
