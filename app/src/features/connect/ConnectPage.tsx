import { Link } from 'react-router-dom'
import { pathTo } from '../../app/features'
import { providers } from '../../config/providers'
import { useLibrary } from '../../data/hooks'
import { DidNotLoad } from '../../parts/DidNotLoad'
import { Icon } from '../../ui/Icon'
import { usePhone } from '../../ui/useMediaQuery'
import { CodesCard } from './CodesCard'
import styles from './ConnectPage.module.css'
import { ExtensionCard } from './ExtensionCard'
import { useConnections } from './useConnections'

/** Where matches come in from on their own: one card per provider, by the way it links. Uploading stays open. */
export default function ConnectPage() {
  const phone = usePhone()
  const connections = useConnections()
  const library = useLibrary()
  const plays = pathTo('plays')

  return (
    <div className={`page ${styles.page}`}>
      {phone && plays && (
        <Link to={plays} className={styles.back}>
          <Icon name="back" size={18} />
          My plays
        </Link>
      )}
      <header className={styles.head}>
        <h1 className="t-headline">Link your matches</h1>
        <p className={styles.lede}>New matches come in on their own. You can still upload any demo.</p>
      </header>

      <div className={styles.cards}>
        {(connections.data ?? []).map((connection) => {
          const provider = providers.find(connection.provider)
          const connect = provider?.connect
          if (!provider || !connect) return null
          if (connection.method === 'codes' && connect.method === 'codes')
            return <CodesCard key={provider.id} provider={provider} connect={connect} connection={connection} library={library.data} />
          if (connection.method === 'extension' && connect.method === 'extension')
            return <ExtensionCard key={provider.id} provider={provider} connect={connect} connection={connection} />
          return null
        })}
      </div>
      {connections.error !== undefined && !connections.data && <DidNotLoad what="Your accounts" retry={connections.retry} />}

      {plays && (
        <p className={styles.foot}>
          LAN, scrim or another demo?
          <Link to={plays} className={styles.footLink}>
            Upload it in My plays
            <Icon name="arrow" size={15} />
          </Link>
        </p>
      )}
    </div>
  )
}
