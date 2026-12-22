import { render } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router-dom'
import { vi } from 'vitest'
import type { PretendServer } from './pretendServer'

/**
 * The live site at an address, in front of a pretend server. What a build offers is settled while its
 * modules load, so they are loaded anew here; import nothing of the site into a test besides types.
 */
export async function renderLive(path: string, server: PretendServer) {
  vi.stubEnv('VITE_DATA', 'server')
  vi.resetModules()
  const [{ App }, { appRoutes }, { createAdapter }] = await Promise.all([import('../app/App'), import('../app/routes'), import('../data/http')])
  const router = createMemoryRouter(appRoutes(), { initialEntries: [path] })
  const user = userEvent.setup({ applyAccept: false })
  const view = render(<App adapter={createAdapter()} router={router} />)
  return { server, router, user, location: () => router.state.location, ...view }
}
