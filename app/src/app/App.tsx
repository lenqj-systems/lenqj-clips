import { RouterProvider, type createBrowserRouter } from 'react-router-dom'
import type { DataAdapter } from '../data/adapter'
import { DataProvider } from '../data/DataProvider'
import { SessionProvider } from './session'

interface AppProps {
  adapter: DataAdapter
  router: ReturnType<typeof createBrowserRouter>
}

/** The whole site: where its data comes from, who is signed in, and its pages. */
export function App({ adapter, router }: AppProps) {
  return (
    <DataProvider adapter={adapter}>
      <SessionProvider>
        <RouterProvider router={router} />
      </SessionProvider>
    </DataProvider>
  )
}
