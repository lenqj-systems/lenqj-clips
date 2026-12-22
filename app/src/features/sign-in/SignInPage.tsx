import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { safeReturn } from '../../app/features'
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
  const [params] = useSearchParams()
  const [busy, setBusy] = useState<ProviderId | null>(null)
  // A provider that did not sign the player in sends them back here with its name.
  const [failed, setFailed] = useState(params.get('failed'))

  // The browser's Back, from the provider's page, brings this one back as it was left: busy.
  useEffect(() => {
    const onShow = (event: PageTransitionEvent) => {
      if (event.persisted) setBusy(null)
    }
    window.addEventListener('pageshow', onShow)
    return () => window.removeEventListener('pageshow', onShow)
  }, [])

  const start = (provider: ProviderId) => {
    setBusy(provider)
    setFailed(null)
    signIn(provider, safeReturn(params.get('next')) ?? '/').catch(() => {
      setBusy(null)
      setFailed(provider)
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
            {providers.find(failed)?.name ?? 'That'} didn’t sign you in. Try again.
          </p>
        )}
        <p className={styles.small}>We never see your password. New here? Signing in makes your account.</p>
      </div>
    </div>
  )
}
