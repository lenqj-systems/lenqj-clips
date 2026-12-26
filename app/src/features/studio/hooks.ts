import { useCallback, useMemo } from 'react'
import type { Topic } from '../../data/adapter'
import { useAdapter, useResource } from '../../data/hooks'
import type { VideoRef } from '../../domain/studio'
import { refKey } from './videoRef'

const STUDIO: readonly Topic[] = ['studio', 'library', 'session']
const MONTAGES: readonly Topic[] = ['studio', 'session']
const DRAFTS: readonly Topic[] = ['drafts', 'session']

/** The montages the player put together, the newest first. */
export function useMontages() {
  const adapter = useAdapter()
  const load = useCallback(() => adapter.studio.getMontages(), [adapter])
  return useResource(load, MONTAGES)
}

export function useEdits() {
  const adapter = useAdapter()
  const load = useCallback(() => adapter.studio.getEdits(), [adapter])
  return useResource(load, STUDIO)
}

export function useDrafts() {
  const adapter = useAdapter()
  const load = useCallback(() => adapter.studio.getDrafts(), [adapter])
  return useResource(load, DRAFTS)
}

export function useMatchKills(matchId: string | undefined) {
  const adapter = useAdapter()
  const load = useCallback(() => (matchId ? adapter.studio.getMatchKills(matchId) : Promise.resolve(undefined)), [adapter, matchId])
  return useResource(load, STUDIO)
}

/** One video: its look, and where making it is. `ref` may change identity on every render. */
export function useVideo(ref: VideoRef | undefined) {
  const adapter = useAdapter()
  const key = ref ? refKey(ref) : ''
  // Keyed on the ref's text so a new object for the same video does not load again.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const stable = useMemo(() => ref, [key])
  const load = useCallback(() => (stable ? adapter.studio.getVideo(stable) : Promise.resolve(undefined)), [adapter, stable])
  return useResource(load, STUDIO)
}

export function useLoadout() {
  const adapter = useAdapter()
  const load = useCallback(() => adapter.studio.getLoadout(), [adapter])
  return useResource(load, STUDIO)
}
