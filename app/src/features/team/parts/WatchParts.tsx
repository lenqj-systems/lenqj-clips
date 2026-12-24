import type { ReactNode } from 'react'
import { providers } from '../../../config/providers'
import type { ProviderId } from '../../../domain/types'
import { Button } from '../../../ui/Button'
import styles from './WatchParts.module.css'

/** Under a video the player may only watch: what there is to know, then what they can do. */
export function WatchRow({ note, children }: { note?: string | undefined; children?: ReactNode }) {
  return (
    <div className={styles.row}>
      {note && <p className={styles.note}>{note}</p>}
      {children}
    </div>
  )
}

/** On a link page, before signing in: the video can be kept once its player is known. */
export function SignInToKeep({ busy, onSignIn }: { busy: boolean; onSignIn: (provider: ProviderId) => void }) {
  const first = providers.list()[0]
  if (!first) return null
  return (
    <WatchRow note="Sign in to keep it">
      <Button variant="next" disabled={busy} onClick={() => onSignIn(first.id)}>
        {busy ? 'Signing in…' : first.signIn}
      </Button>
    </WatchRow>
  )
}
