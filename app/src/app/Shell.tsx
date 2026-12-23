import { Outlet, ScrollRestoration } from 'react-router-dom'
import { NoticeProvider } from '../ui/NoticeProvider'
import { usePhone } from '../ui/useMediaQuery'
import { ViewerProvider } from '../viewer/ViewerProvider'
import { navFor } from './features'
import { Footer } from './Footer'
import { Header } from './Header'
import { useSessionState } from './session'
import styles from './Shell.module.css'
import { TabBar } from './TabBar'
import { UploadProvider } from './upload'
import { useFocusInView } from './useFocusInView'

/** The frame around every page: header, footer, the phone's tab bar, and the things any page can open. */
export function Shell() {
  const { session } = useSessionState()
  const phone = usePhone()
  useFocusInView()
  const tabs = phone && session ? navFor(true) : []

  return (
    <div className={styles.shell}>
      <NoticeProvider>
        <UploadProvider>
          <ViewerProvider>
            <a href="#main" className={styles.skip}>
              Skip to content
            </a>
            <Header />
            <main id="main" tabIndex={-1} className={styles.main}>
              <Outlet />
            </main>
            <Footer />
            {tabs.length > 1 && <TabBar items={tabs} />}
            <ScrollRestoration />
          </ViewerProvider>
        </UploadProvider>
      </NoticeProvider>
    </div>
  )
}
