import { useCallback, useState } from 'react'
import { useSessionState } from '../../app/session'
import type { Topic } from '../../data/adapter'
import { useAdapter, useResource } from '../../data/hooks'
import type { ProviderId } from '../../domain/types'
import { useNotice } from '../../ui/notice'

// The team area reads the player's own plays from the library too, so it listens to both.
const TEAM_AND_LIBRARY: readonly Topic[] = ['team', 'library']
const TEAM_ONLY: readonly Topic[] = ['team']

/** The other four players of one of the player's demos. */
export function useMatchTeam(matchId: string) {
  const adapter = useAdapter()
  const load = useCallback(() => adapter.team.getMatchTeam(matchId), [adapter, matchId])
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

export function useClaim(code: string) {
  const adapter = useAdapter()
  const load = useCallback(() => adapter.team.getClaim(code), [adapter, code])
  return useResource(load, TEAM_ONLY)
}

export function useInvite(code: string) {
  const adapter = useAdapter()
  const load = useCallback(() => adapter.team.getInvite(code), [adapter, code])
  return useResource(load, TEAM_ONLY)
}

/** A page path as the full address someone else can open. */
export function absoluteUrl(path: string): string {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '')
  return new URL(`${base}${path}`, window.location.origin).href
}

/** The address without "https://": how the invite panel shows the team's link. */
export function shownUrl(path: string): string {
  return absoluteUrl(path).replace(/^https?:\/\//, '')
}

/**
 * Copies links and remembers which ones were copied, so their buttons read "Link copied".
 * The keys are whatever the screen uses to tell its links apart.
 */
export function useCopyLinks() {
  const notice = useNotice()
  const [copied, setCopied] = useState<ReadonlySet<string>>(() => new Set())

  const copy = useCallback(
    (key: string, path: string) => {
      const done = () => setCopied((was) => new Set(was).add(key))
      const failed = () => notice('The link didn’t copy. Try again.')
      if (!navigator.clipboard?.writeText) {
        failed()
        return
      }
      navigator.clipboard.writeText(absoluteUrl(path)).then(done, failed)
    },
    [notice],
  )

  const isCopied = useCallback((key: string) => copied.has(key), [copied])
  return { copy, isCopied }
}

/**
 * Signing in on a link page (a teammate's plays, a team's invite): the visitor signs in on the site
 * if they are not yet, then the link's server step runs with the account they used.
 * The button reads "Signing in…" until both are done.
 */
export function useLinkSignIn(accept: (provider: ProviderId) => Promise<unknown>) {
  const notice = useNotice()
  const { session, signIn: signInSite } = useSessionState()
  const [busy, setBusy] = useState<ProviderId | null>(null)
  const signIn = (provider: ProviderId) => {
    if (busy) return
    setBusy(provider)
    const first = session ? Promise.resolve() : signInSite(provider)
    first
      .then(() => accept(provider))
      .catch(() => notice('Signing in didn’t work. Try again.'))
      .finally(() => setBusy(null))
  }
  return { busy, signIn }
}

/**
 * Whether a team video is posted, changed at once on screen and then on the server, as usePosted
 * does for the player's own montages. The server's answer wins when it arrives; a refusal puts it back.
 */
export function useTeamPosted(id: string, serverPosted: boolean, set: (id: string, posted: boolean) => Promise<void>) {
  const notice = useNotice()
  const [state, setState] = useState({ id, server: serverPosted, posted: serverPosted })
  if (state.id !== id || state.server !== serverPosted) setState({ id, server: serverPosted, posted: serverPosted })

  const toggle = () => {
    const next = !state.posted
    setState((was) => ({ ...was, posted: next }))
    set(id, next).catch((error: unknown) => {
      setState((was) => ({ ...was, posted: !next }))
      notice(error instanceof Error && error.message ? error.message : 'That didn’t work. Try again.')
    })
  }

  return [state.posted, toggle] as const
}
