import type { ReactNode } from 'react'
import { signedInHome } from '../app/features'
import { useSessionState } from '../app/session'
import { ButtonLink } from '../ui/Button'
import styles from './PageMessage.module.css'

/** Where to go from a page with nothing on it: "Go to Studio". */
export interface NextPage {
  to: string | undefined
  label: string
}

interface PageMessageProps {
  title: string
  line: string
  /** Home when there is nothing nearer. */
  next?: NextPage | undefined
  /** Another way on, in place of the link: Try again. */
  children?: ReactNode
}

/** A page with nothing to show: what happened, why, and the way on. */
export function PageMessage({ title, line, next, children }: PageMessageProps) {
  const { session } = useSessionState()
  const to = next?.to
  return (
    <div className={`page ${styles.wrap}`}>
      <h1 className="t-headline">{title}</h1>
      <p className="soft">{line}</p>
      {children ?? (
        <ButtonLink to={to ?? (session ? signedInHome() : '/')} variant="next">
          {to ? next?.label : 'Go home'}
        </ButtonLink>
      )}
    </div>
  )
}
