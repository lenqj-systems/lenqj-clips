import { useCallback, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { useSessionState } from '../../app/session'
import { useBroughtBack } from '../../app/useBroughtBack'
import type { Topic } from '../../data/adapter'
import { useAdapter, useLibrary, useResource } from '../../data/hooks'
import type { TeamPlay } from '../../domain/teammates'
import type { Picture, ProviderId } from '../../domain/types'
import { useFailed } from '../../parts/useFailed'
import { useSwitch } from '../../parts/useSwitch'
import { playItem } from '../../viewer/items'
import type { ViewerItem } from '../../viewer/types'
import { watchPlayItem, type WatchContext } from './items'

// The team area reads the player's own plays from the library too, so it listens to both.
const TEAM_AND_LIBRARY: readonly Topic[] = ['team', 'library']
const TEAM_ONLY: readonly Topic[] = ['team']

/** The other players on the player's side of one of their demos. */
export function useMatchTeam(matchId: string) {
  const adapter = useAdapter()
  const load = useCallback(() => adapter.teammates.getMatchTeam(matchId), [adapter, matchId])
  return useResource(load, TEAM_AND_LIBRARY)
}

/** The player's team, or null before they have one. */
export function useTeam() {
  const adapter = useAdapter()
  const load = useCallback(() => adapter.team.getTeam(), [adapter])
  return useResource(load, TEAM_AND_LIBRARY)
}

export function useTeamCandidates() {
  const adapter = useAdapter()
  const load = useCallback(() => adapter.team.getTeamCandidates(), [adapter])
  return useResource(load, TEAM_ONLY)
}

/** A teammate's link. Once the plays are theirs, their montage arrives with the library. */
export function useClaim(code: string) {
  const adapter = useAdapter()
  const load = useCallback(() => adapter.teammates.getClaim(code), [adapter, code])
  return useResource(load, TEAM_AND_LIBRARY)
}

/** The teams that asked the player in, while they have none. */
export function useInvites() {
  const adapter = useAdapter()
  const load = useCallback(() => adapter.team.getInvites(), [adapter])
  return useResource(load, TEAM_ONLY)
}

export function useInvite(code: string) {
  const adapter = useAdapter()
  const load = useCallback(() => adapter.team.getInvite(code), [adapter, code])
  return useResource(load, TEAM_ONLY)
}

/**
 * Remembers which links the player sent from a list (one per teammate), so their buttons keep
 * reading "Link copied". The keys are whatever the screen uses to tell its links apart.
 */
export function useCopiedLinks() {
  const [copied, setCopied] = useState<ReadonlySet<string>>(() => new Set())
  const markCopied = useCallback((key: string) => setCopied((was) => new Set(was).add(key)), [])
  const isCopied = useCallback((key: string) => copied.has(key), [copied])
  return { markCopied, isCopied }
}

/**
 * Signing in on a link page (a teammate's plays, a team's invite): `accept` signs in to what the link gives. The real
 * server leaves for the provider's page there, and the page that opens again is the answer; the sample then signs the
 * visitor in on the site too. The button reads "Signing in…" until it is done.
 */
export function useLinkSignIn(accept: (provider: ProviderId) => Promise<unknown>) {
  const failed = useFailed()
  const { session, signIn: signInSite } = useSessionState()
  const location = useLocation()
  const [busy, setBusy] = useState<ProviderId | null>(null)
  useBroughtBack(useCallback(() => setBusy(null), []))
  const signIn = (provider: ProviderId) => {
    if (busy) return
    setBusy(provider)
    accept(provider)
      .then(() => (session ? undefined : signInSite(provider, location.pathname + location.search)))
      .catch(failed('Signing in didn’t work. Try again.'))
      .finally(() => setBusy(null))
  }
  return { busy, signIn }
}

/** Asks for the montage of one of the team's matches. It is on its way when the team's montages say so. */
export function useMakeMontage(matchId: string) {
  const adapter = useAdapter()
  const failed = useFailed()
  const [asking, setAsking] = useState(false)
  const make = () => {
    setAsking(true)
    adapter.team
      .makeMatchMontage(matchId)
      .catch(failed('The montage didn’t start. Try again.'))
      .finally(() => setAsking(false))
  }
  return { asking, make }
}

/** Whether a team video is posted, and the way to post it or take it back; `set` tells the server. */
export function useTeamPosted(id: string, posted: boolean, set: (id: string, posted: boolean) => Promise<void>) {
  const [on, change] = useSwitch({ of: id, server: posted, change: (next) => set(id, next) })
  return [on, () => change(!on)] as const
}

/** A play as the viewer opens it: with all there is to do when it is in the player's library, only to watch when it is not. */
export function usePlayItem() {
  const { session } = useSessionState()
  const { data: library } = useLibrary()
  return (play: TeamPlay, facts: readonly string[], context: WatchContext, avatar?: Picture): ViewerItem => {
    const own = library?.plays[play.id]
    if (!own || !session) return watchPlayItem(play, facts, context, avatar)
    return playItem(own, library.matches.find((match) => match.id === own.matchId), session.player)
  }
}
