import { Suspense, useState } from 'react'
import { Navigate, useLocation, useSearchParams } from 'react-router-dom'
import { PageMessage } from '../parts/PageMessage'
import { Button } from '../ui/Button'
import { pathTo, safeReturn, signedInHome, type FeatureDefinition } from './features'
import { useSessionState } from './session'
import { usePageTitle } from './usePageTitle'

/** Shows a page to the people it is for, and sends everyone else where they belong. */
export function Gate({ feature }: { feature: FeatureDefinition }) {
  const { session, loading, failed } = useSessionState()
  const location = useLocation()
  const [params] = useSearchParams()
  usePageTitle(feature.tabTitle ?? feature.title)

  if (loading) return null
  if (failed) return <NotAnswering />

  if (feature.audience === 'signedIn' && !session) {
    const here = encodeURIComponent(location.pathname + location.search)
    return <Navigate to={`${pathTo('sign-in') ?? '/'}?next=${here}`} replace />
  }

  if (feature.audience === 'signedOut' && session) {
    return <Navigate to={safeReturn(params.get('next')) ?? feature.signedInPath ?? signedInHome()} replace />
  }

  const Page = feature.page
  return (
    <Suspense fallback={null}>
      <Page />
    </Suspense>
  )
}

/** Nobody told the site who is here, so it cannot say who the page is for: sending anyone to sign in would be a guess. */
function NotAnswering() {
  const { retry } = useSessionState()
  const [trying, setTrying] = useState(false)
  const again = () => {
    setTrying(true)
    void retry().finally(() => setTrying(false))
  }
  return (
    <PageMessage title="Can’t connect." line="Check your internet, or try again in a moment.">
      <Button variant="next" disabled={trying} aria-busy={trying || undefined} onClick={again}>
        Try again
      </Button>
    </PageMessage>
  )
}
