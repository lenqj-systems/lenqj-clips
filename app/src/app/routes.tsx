import type { RouteObject } from 'react-router-dom'
import NotFoundPage from '../features/not-found/NotFoundPage'
import { features } from './features'
import { Gate } from './Gate'
import { PageBroke } from './PageBroke'
import { Shell } from './Shell'

/** The site's routes, made from the feature list. */
export function appRoutes(): RouteObject[] {
  return [
    {
      element: <Shell />,
      errorElement: <PageBroke />,
      children: [
        {
          // A page that breaks leaves the header and the way to the others.
          errorElement: <PageBroke />,
          children: [
            ...features.list().map((feature) => ({ id: feature.id, path: feature.path, element: <Gate feature={feature} /> })),
            { path: '*', element: <NotFoundPage /> },
          ],
        },
      ],
    },
  ]
}
