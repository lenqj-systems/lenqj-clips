import { Suspense } from 'react'
import { Navigate, useLocation, useSearchParams } from 'react-router-dom'
import { pathTo, safeReturn, signedInHome, type FeatureDefinition } from './features'
import { useSessionState } from './session'
import { usePageTitle } from './usePageTitle'

/** Shows a page to the people it is for, and sends everyone else where they belong. */
export function Gate({ feature }: { feature: FeatureDefinition }) {
  const { session, loading } = useSessionState()
  const location = useLocation()
  const [params] = useSearchParams()
  usePageTitle(feature.tabTitle ?? feature.title)

  if (loading) return null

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
