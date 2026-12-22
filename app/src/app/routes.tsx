import type { RouteObject } from 'react-router-dom'
import NotFoundPage from '../features/not-found/NotFoundPage'
import { features } from './features'
import { Gate } from './Gate'
import { Shell } from './Shell'

/** The site's routes, made from the feature list. */
export function appRoutes(): RouteObject[] {
  return [
    {
      element: <Shell />,
      children: [
        ...features.list().map((feature) => ({ id: feature.id, path: feature.path, element: <Gate feature={feature} /> })),
        { path: '*', element: <NotFoundPage /> },
      ],
    },
  ]
}
