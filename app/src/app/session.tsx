import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useAdapter } from '../data/hooks'
import type { ProviderId, Session } from '../domain/types'

interface SessionState {
  session: Session | null
  /** True until we know whether someone is signed in. */
  loading: boolean
  signIn: (provider: ProviderId) => Promise<void>
  /** Signs out at once. Screens send the player to the sign-out page instead of calling this. */
  signOut: () => void
}

const SessionContext = createContext<SessionState | null>(null)

export function SessionProvider({ children }: { children: ReactNode }) {
  const adapter = useAdapter()
  const [state, setState] = useState<{ session: Session | null; loading: boolean }>({ session: null, loading: true })

  useEffect(() => {
    let alive = true
    let latest = 0
    const load = () => {
      const call = ++latest
      void adapter.getSession().then((session) => {
        if (alive && call === latest) setState({ session, loading: false })
      })
    }
    load()
    const stop = adapter.subscribe('session', load)
    return () => {
      alive = false
      stop()
    }
  }, [adapter])

  const signIn = useCallback(
    async (provider: ProviderId) => {
      const session = await adapter.signIn(provider)
      setState({ session, loading: false })
    },
    [adapter],
  )

  const signOut = useCallback(() => {
    setState({ session: null, loading: false })
    void adapter.signOut()
  }, [adapter])

  const value = useMemo<SessionState>(() => ({ ...state, signIn, signOut }), [state, signIn, signOut])
  return <SessionContext value={value}>{children}</SessionContext>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useSessionState(): SessionState {
  const state = useContext(SessionContext)
  if (!state) throw new Error('useSessionState needs a SessionProvider above it.')
  return state
}
