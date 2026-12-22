import { Link } from 'react-router-dom'
import { live } from '../config/site'
import { cx } from '../ui/cx'
import { Logo } from '../ui/logo/Logo'
import { navFor, pathTo, signedInHome, signInPath, visitorLinks } from './features'
import styles from './Footer.module.css'
import { useSessionState } from './session'

/** What a visitor should know about what is on the pages. */
const NOTE = live
  ? 'LENQJ is not affiliated with Valve. Map pictures belong to Valve.'
  : 'Sample content: every title, name and number is made up. Pictures: official Valve screenshots, standing in for frames from real demos.'

export function Footer() {
  const { session } = useSessionState()
  const links = session
    ? [...navFor(true).map((feature) => ({ to: feature.path, label: feature.title })), { to: pathTo('sign-out') ?? '/', label: 'Sign out' }]
    : [...visitorLinks(), { to: signInPath(), label: 'Sign in' }]

  return (
    <footer className={styles.footer}>
      <div className={cx('page', styles.inner)}>
        <div className={styles.start}>
          <Link to={session ? signedInHome() : '/'} aria-label="LENQJ, home">
            <Logo height={18} />
          </Link>
          <ul className={styles.links}>
            {links.map((link) => (
              <li key={link.to}>
                <Link to={link.to} className={styles.link}>
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <p className={styles.note}>{NOTE}</p>
      </div>
    </footer>
  )
}
