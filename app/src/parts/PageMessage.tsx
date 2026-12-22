import type { ReactNode } from 'react'
import { signedInHome } from '../app/features'
import { useSessionState } from '../app/session'
import { ButtonLink } from '../ui/Button'
import styles from './PageMessage.module.css'

interface PageMessageProps {
  title: string
  line: string
  /** The one way on; Go home when there is nothing better. */
  children?: ReactNode
}

/** A page with nothing to show: what happened, why, and the way on. */
export function PageMessage({ title, line, children }: PageMessageProps) {
  const { session } = useSessionState()
  return (
    <div className={`page ${styles.wrap}`}>
      <h1 className="t-headline">{title}</h1>
      <p className="soft">{line}</p>
      {children ?? (
        <ButtonLink to={session ? signedInHome() : '/'} variant="next">
          Go home
        </ButtonLink>
      )}
    </div>
  )
}
