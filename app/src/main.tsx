import '@fontsource-variable/hubot-sans/wdth.css'
import './design/global.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter } from 'react-router-dom'
import { App } from './app/App'
import { appRoutes } from './app/routes'
import { createSampleAdapter, sampleOptionsFrom } from './data/sample/sampleAdapter'

// The sample adapter stands in for the server; the address can set it up for screenshots (?still, ?connect=).
const adapter = createSampleAdapter(sampleOptionsFrom(window.location.search))
const router = createBrowserRouter(appRoutes(), { basename: import.meta.env.BASE_URL.replace(/\/$/, '') || undefined })

const root = document.getElementById('root')
if (!root) throw new Error('index.html needs a #root element.')

createRoot(root).render(
  <StrictMode>
    <App adapter={adapter} router={router} />
  </StrictMode>,
)
