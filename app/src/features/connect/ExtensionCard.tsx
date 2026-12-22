import { useState } from 'react'
import type { ExtensionConnect, ProviderDefinition } from '../../config/providers'
import { useAdapter } from '../../data/hooks'
import type { ExtensionConnection } from '../../domain/connections'
import { useFailed } from '../../parts/useFailed'
import { Button } from '../../ui/Button'
import { Icon } from '../../ui/Icon'
import { usePhone } from '../../ui/useMediaQuery'
import styles from './ConnectPage.module.css'
import { StatusPill } from './parts/StatusPill'
import { useKeepFocus } from './parts/useKeepFocus'

interface ExtensionCardProps {
  provider: ProviderDefinition
  connect: ExtensionConnect
  connection: ExtensionConnection
}

/** A provider whose demos our browser extension sends (FACEIT). A phone cannot add one, so it says where to. */
export function ExtensionCard({ provider, connect, connection }: ExtensionCardProps) {
  const adapter = useAdapter()
  const failed = useFailed()
  const phone = usePhone()
  const [busy, setBusy] = useState(false)
  const headingId = `connect-${provider.id}`
  const added = connection.status === 'linked'
  // Add and Remove swap places: the focus stays on the card.
  const [keepRef, arm] = useKeepFocus<HTMLElement>()

  const set = (next: boolean) => {
    arm()
    setBusy(true)
    adapter.connections.setExtension(provider.id, next).then(
      () => setBusy(false),
      (error: unknown) => {
        setBusy(false)
        failed('That didn’t work. Try again.')(error)
      },
    )
  }

  return (
    <section ref={keepRef} tabIndex={-1} aria-labelledby={headingId} className={styles.card}>
      <div className={styles.cardHead}>
        <h2 id={headingId} className={styles.cardTitle}>
          {provider.name}
        </h2>
        <StatusPill tone={added ? 'on' : 'off'}>{added ? 'Added' : 'Not added'}</StatusPill>
      </div>
      <p className={styles.brings}>{connect.brings}</p>
      {added ? (
        <>
          <p className={styles.added}>{connect.added}</p>
          {!phone && (
            <div className={styles.extensionEnd}>
              <Button variant="text" disabled={busy} onClick={() => set(false)}>
                {connect.remove}
              </Button>
            </div>
          )}
        </>
      ) : phone ? (
        <p className={styles.elsewhere}>
          <Icon name="screen" size={18} />
          {connect.elsewhere}
        </p>
      ) : (
        <div className={styles.extensionStart}>
          <Button icon="plus" disabled={busy} onClick={() => set(true)}>
            {connect.add}
          </Button>
        </div>
      )}
    </section>
  )
}
