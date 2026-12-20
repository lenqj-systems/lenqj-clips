import { signedInHome } from '../../app/features'
import { useSessionState } from '../../app/session'
import { usePageTitle } from '../../app/usePageTitle'
import { ButtonLink } from '../../ui/Button'
import styles from './NotFoundPage.module.css'

export default function NotFoundPage() {
  const { session } = useSessionState()
  usePageTitle('Not found')
  return (
    <div className={`page ${styles.wrap}`}>
      <h1 className="t-headline">Nothing here.</h1>
      <p className="soft">This page doesn’t exist.</p>
      <ButtonLink to={session ? signedInHome() : '/'} variant="next">
        Go home
      </ButtonLink>
    </div>
  )
}
