import { pathTo } from '../../app/features'
import type { VideoRef } from '../../domain/studio'

/** The video as an address's search text, which is also its key: "play=p6", "mix", "cut=vtg". */
export function refKey(ref: VideoRef): string {
  const value = (text: string) => encodeURIComponent(text)
  switch (ref.kind) {
    case 'play':
      return `play=${value(ref.playId)}`
    case 'montage':
      return `montage=${value(ref.montageId)}`
    case 'edit':
      return `edit=${value(ref.editId)}`
    case 'mix':
      return 'mix'
    case 'cut':
      return `cut=${value(ref.matchId)}`
  }
}

/** Which video the setup pages are for, from their address. */
export function refFromSearch(params: URLSearchParams): VideoRef | undefined {
  const play = params.get('play')
  if (play) return { kind: 'play', playId: play }
  const montage = params.get('montage')
  if (montage) return { kind: 'montage', montageId: montage }
  const edit = params.get('edit')
  if (edit) return { kind: 'edit', editId: edit }
  if (params.has('mix')) return { kind: 'mix' }
  const cut = params.get('cut')
  if (cut) return { kind: 'cut', matchId: cut }
  return undefined
}

/** Set up the video. With `tune`, the setup opens on Fine-tune. */
export function setupPath(ref: VideoRef, tune = false): string {
  return `${pathTo('studio-setup') ?? '/'}?${refKey(ref)}${tune ? '&tune' : ''}`
}

export function advancedPath(ref: VideoRef): string {
  return `${pathTo('studio-advanced') ?? '/'}?${refKey(ref)}`
}

/** Where the setup goes back to, and what that is called. */
export function backOf(ref: VideoRef, title: string | undefined): { to: string | undefined; label: string } {
  switch (ref.kind) {
    case 'play':
    case 'montage':
      return { to: pathTo('plays'), label: 'My plays' }
    case 'edit':
      return { to: pathTo('studio-edit', { editId: ref.editId }), label: title ?? 'Edit' }
    case 'mix':
      return { to: pathTo('studio-montage'), label: 'Your montage' }
    case 'cut':
      return { to: pathTo('studio-match', { matchId: ref.matchId }), label: title ?? 'Pick kills' }
  }
}
