import '@fontsource-variable/hubot-sans/wdth.css'
import './design/global.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter } from 'react-router-dom'
import { App } from './app/App'
import { appRoutes } from './app/routes'

const root = document.getElementById('root')
if (!root) throw new Error('index.html needs a #root element.')

// Read here and not through config/site.ts, so the build that talks to the server leaves the sample data out.
const { createAdapter } = await (import.meta.env.VITE_DATA === 'server' ? import('./data/http') : import('./data/sample'))
const router = createBrowserRouter(appRoutes(), { basename: import.meta.env.BASE_URL.replace(/\/$/, '') || undefined })

createRoot(root).render(
  <StrictMode>
    <App adapter={createAdapter()} router={router} />
  </StrictMode>,
)
