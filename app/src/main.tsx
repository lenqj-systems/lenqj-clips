import '@fontsource-variable/hubot-sans/wdth.css'
import './design/global.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter } from 'react-router-dom'
import { App } from './app/App'
import { appRoutes } from './app/routes'
import { createSampleAdapter } from './data/sample/sampleAdapter'

// The sample adapter stands in for the server. ?still holds every demo where it is, for screenshots.
const adapter = createSampleAdapter({ paused: new URLSearchParams(window.location.search).has('still') })
const router = createBrowserRouter(appRoutes(), { basename: import.meta.env.BASE_URL.replace(/\/$/, '') || undefined })

const root = document.getElementById('root')
if (!root) throw new Error('index.html needs a #root element.')

createRoot(root).render(
  <StrictMode>
    <App adapter={adapter} router={router} />
  </StrictMode>,
)
