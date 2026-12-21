import { cx } from '../../../ui/cx'
import NotFoundPage from '../../not-found/NotFoundPage'
import styles from './Missing.module.css'

interface MissingProps {
  /** The answer is still on its way, or the one on screen is for another address. */
  waiting: boolean
  error: unknown
}

/** A page named by its address while it has nothing to show: nothing yet, a line if loading failed, or Not found. */
export function Missing({ waiting, error }: MissingProps) {
  if (waiting) return null
  if (error) return <p className={cx('page', styles.failed)}>Couldn’t load this page. Try again.</p>
  return <NotFoundPage />
}
