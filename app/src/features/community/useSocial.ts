import { useCallback } from 'react'
import type { Topic } from '../../data/adapter'
import { useAdapter, useResource } from '../../data/hooks'

// Follows and sign-ins change what these pages show; the profile and the challenge read the player's plays too.
const SOCIAL: readonly Topic[] = ['social', 'community', 'session']
const SOCIAL_AND_PLAYS: readonly Topic[] = ['social', 'community', 'session', 'library']
// A player's page also shows what they chose on /settings/sharing.
const PROFILE: readonly Topic[] = ['social', 'community', 'session', 'library', 'sharing']

/** This week's posted plays, ranked, and last week's winners. */
export function useWeek() {
  const adapter = useAdapter()
  const load = useCallback(() => adapter.social.getWeek(), [adapter])
  return useResource(load, SOCIAL_AND_PLAYS)
}

export function useChallenge() {
  const adapter = useAdapter()
  const load = useCallback(() => adapter.social.getChallenge(), [adapter])
  return useResource(load, SOCIAL_AND_PLAYS)
}

/** A clip with its +rep and comments; nothing is asked while there is no id. */
export function useClipThread(clipId: string | undefined) {
  const adapter = useAdapter()
  const load = useCallback(() => (clipId ? adapter.social.getClip(clipId) : Promise.resolve(undefined)), [adapter, clipId])
  return useResource(load, SOCIAL)
}

export function useCreatorPage(creatorId: string) {
  const adapter = useAdapter()
  const load = useCallback(() => adapter.social.getCreator(creatorId), [adapter, creatorId])
  return useResource(load, SOCIAL_AND_PLAYS)
}

export function usePublicProfile(handle: string) {
  const adapter = useAdapter()
  const load = useCallback(() => adapter.social.getProfile(handle), [adapter, handle])
  return useResource(load, PROFILE)
}

export function useSearch(query: string) {
  const adapter = useAdapter()
  const load = useCallback(() => adapter.social.search(query), [adapter, query])
  return useResource(load, SOCIAL)
}
