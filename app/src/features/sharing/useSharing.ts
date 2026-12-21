import { useCallback } from 'react'
import type { Topic } from '../../data/adapter'
import { useAdapter, useResource } from '../../data/hooks'
import type { DownloadTarget } from '../../domain/types'

const SHARING: readonly Topic[] = ['sharing', 'session']
const SHARING_AND_LIBRARY: readonly Topic[] = ['sharing', 'library', 'session', 'community']

/** The player's page, the sites they post to and what went there. */
export function useSharingSettings() {
  const adapter = useAdapter()
  const load = useCallback(() => adapter.sharing.getSettings(), [adapter])
  return useResource(load, SHARING)
}

/** Where one of the player's videos stands on each site. */
export function useShare(target: DownloadTarget) {
  const adapter = useAdapter()
  const { kind, id } = target
  const load = useCallback(() => adapter.sharing.getShare({ kind, id }), [adapter, kind, id])
  return useResource(load, SHARING)
}

/** A video's public page, for anyone with its link. */
export function usePublicVideo(id: string) {
  const adapter = useAdapter()
  const load = useCallback(() => adapter.sharing.getPublicVideo(id), [adapter, id])
  return useResource(load, SHARING_AND_LIBRARY)
}
