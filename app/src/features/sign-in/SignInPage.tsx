import { useState } from 'react'
import { useSessionState } from '../../app/session'
import { art } from '../../config/art'
import { providers } from '../../config/providers'
import type { ProviderId } from '../../domain/types'
import { Button } from '../../ui/Button'
import { Picture } from '../../ui/Picture'
import styles from './SignInPage.module.css'

/** One step: pick the account you play on. After it, the page you came from opens. */
export default function SignInPage() {
  const { signIn } = useSessionState()
  const [busy, setBusy] = useState<ProviderId | null>(null)
  const [failed, setFailed] = useState(false)

  const start = (provider: ProviderId) => {
    setBusy(provider)
    setFailed(false)
    signIn(provider).catch(() => {
      setBusy(null)
      setFailed(true)
    })
  }

  return (
    <div className={styles.screen}>
      <span className={styles.backdrop}>
        <Picture picture={art.signIn} alt="" eager />
      </span>
      <div className={styles.card}>
        <div className={styles.intro}>
          <h1 className="t-headline">Sign in</h1>
          <p className="soft">Your demos, plays and stats in one place.</p>
        </div>
        <div className={styles.buttons}>
          {providers.list().map((provider, index) => (
            <Button
              key={provider.id}
              variant={index === 0 ? 'next' : 'tonal'}
              size="lg"
              block
              disabled={busy !== null}
              onClick={() => start(provider.id)}
            >
              {busy === provider.id ? 'Signing in…' : provider.signIn}
            </Button>
          ))}
        </div>
        {failed && (
          <p role="alert" className={styles.alert}>
            That didn’t work. Try again.
          </p>
        )}
        <p className={styles.small}>We never see your password. New here? Signing in makes your account.</p>
      </div>
    </div>
  )
}
