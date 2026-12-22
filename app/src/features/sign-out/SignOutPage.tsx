import { useCallback, useEffect, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { useSessionState } from '../../app/session'
import { PageMessage } from '../../parts/PageMessage'
import { Button } from '../../ui/Button'

/**
 * Signing out is a place, not a button handler: the player leaves the page they were on first,
 * so no page meant for signed-in players is ever shown without them.
 */
export default function SignOutPage() {
  const { session, signOut } = useSessionState()
  const [failed, setFailed] = useState(false)

  const leave = useCallback(() => {
    signOut().catch(() => setFailed(true))
  }, [signOut])

  useEffect(() => {
    if (session) leave()
  }, [session, leave])

  if (!session) return <Navigate to="/" replace />
  if (!failed) return null
  return (
    <PageMessage title="You’re still signed in." line="Check your internet, or try again in a moment.">
      <Button variant="next" onClick={leave}>
        Try again
      </Button>
    </PageMessage>
  )
}
