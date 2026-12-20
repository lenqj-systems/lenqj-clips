import { useEffect } from 'react'
import { Navigate } from 'react-router-dom'
import { useSessionState } from '../../app/session'

/**
 * Signing out is a place, not a button handler: the player leaves the page they were on first,
 * so no page meant for signed-in players is ever shown without them.
 */
export default function SignOutPage() {
  const { session, signOut } = useSessionState()
  useEffect(() => {
    if (session) signOut()
  }, [session, signOut])
  return session ? null : <Navigate to="/" replace />
}
