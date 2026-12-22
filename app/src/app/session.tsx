import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useAdapter } from '../data/hooks'
import type { ProviderId, Session } from '../domain/types'

interface SessionState {
  session: Session | null
  /** True until we know whether someone is signed in. */
  loading: boolean
  /** Nobody answered when the site asked who is signed in, so no page knows who it is for. */
  failed: boolean
  /** Asks again who is signed in. */
  retry: () => Promise<void>
  /** `returnTo` is the page to open once signed in, when the provider's own page comes in between. */
  signIn: (provider: ProviderId, returnTo: string) => Promise<void>
  /** Screens send the player to the sign-out page instead of calling this. */
  signOut: () => Promise<void>
}

interface Known {
  session: Session | null
  state: 'loading' | 'known' | 'failed'
}

const SessionContext = createContext<SessionState | null>(null)

export function SessionProvider({ children }: { children: ReactNode }) {
  const adapter = useAdapter()
  const [{ session, state }, setKnown] = useState<Known>({ session: null, state: 'loading' })
  const latest = useRef(0)

  const load = useCallback(async () => {
    const call = ++latest.current
    const known = await adapter.getSession().then(
      (found): Known => ({ session: found, state: 'known' }),
      () => undefined,
    )
    if (call !== latest.current) return
    // Once it is known who is here, one request that goes wrong does not change it.
    setKnown((was) => known ?? (was.state === 'known' ? was : { session: null, state: 'failed' }))
  }, [adapter])

  useEffect(() => {
    void load()
    const stop = adapter.subscribe('session', () => void load())
    return () => {
      latest.current += 1
      stop()
    }
  }, [adapter, load])

  useEffect(() => {
    if (state !== 'failed') return
    const again = () => void load()
    window.addEventListener('online', again)
    return () => window.removeEventListener('online', again)
  }, [state, load])

  const signIn = useCallback(
    async (provider: ProviderId, returnTo: string) => {
      const found = await adapter.signIn(provider, returnTo)
      setKnown({ session: found, state: 'known' })
    },
    [adapter],
  )

  const signOut = useCallback(async () => {
    await adapter.signOut()
    setKnown({ session: null, state: 'known' })
  }, [adapter])

  const value = useMemo<SessionState>(
    () => ({ session, loading: state === 'loading', failed: state === 'failed', retry: load, signIn, signOut }),
    [session, state, load, signIn, signOut],
  )
  return <SessionContext value={value}>{children}</SessionContext>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useSessionState(): SessionState {
  const state = useContext(SessionContext)
  if (!state) throw new Error('useSessionState needs a SessionProvider above it.')
  return state
}
