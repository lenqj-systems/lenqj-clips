import { render } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router-dom'
import { App } from '../app/App'
import { appRoutes } from '../app/routes'
import { createSampleAdapter, type SampleAdapterOptions } from '../data/sample/sampleAdapter'

/**
 * The whole site at an address, on the sample data. Demos are held still unless a test asks
 * otherwise, and nothing is remembered between tests.
 */
export function renderApp(path: string, options: SampleAdapterOptions = {}) {
  const adapter = createSampleAdapter({ paused: true, storage: null, ...options })
  const router = createMemoryRouter(appRoutes(), { initialEntries: [path] })
  // Players can drop any file, so the picker's list of endings is not applied here.
  const user = userEvent.setup({ applyAccept: false })
  const view = render(<App adapter={adapter} router={router} />)
  return { adapter, router, user, location: () => router.state.location, ...view }
}
