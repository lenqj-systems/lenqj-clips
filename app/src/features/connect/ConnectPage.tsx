import { Link } from 'react-router-dom'
import { pathTo } from '../../app/features'
import { providers } from '../../config/providers'
import { useLibrary } from '../../data/hooks'
import { DidNotLoad } from '../../parts/DidNotLoad'
import { Icon } from '../../ui/Icon'
import { PageHead } from '../../ui/PageHead'
import { CodesCard } from './CodesCard'
import styles from './ConnectPage.module.css'
import { ExtensionCard } from './ExtensionCard'
import { useConnections } from './useConnections'

/** Where matches come in from on their own: one card per provider, by the way it links. Uploading stays open. */
export default function ConnectPage() {
  const connections = useConnections()
  const library = useLibrary()
  const plays = pathTo('plays')

  return (
    <div className="page">
      <PageHead title="Link your matches" back={{ to: plays, label: 'My plays' }}>
        New matches come in on their own. You can still upload any demo.
      </PageHead>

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
            <Icon name="arrow" size="sm" />
          </Link>
        </p>
      )}
    </div>
  )
}
