import { Link } from 'react-router-dom'
import { cx } from '../ui/cx'
import { Logo } from '../ui/logo/Logo'
import { navFor, pathTo, signedInHome, visitorLinks } from './features'
import styles from './Footer.module.css'
import { useSessionState } from './session'

export function Footer() {
  const { session } = useSessionState()
  const links = session
    ? [...navFor(true).map((feature) => ({ to: feature.path, label: feature.title })), { to: pathTo('sign-out') ?? '/', label: 'Sign out' }]
    : [...visitorLinks(), { to: pathTo('sign-in') ?? '/', label: 'Sign in' }]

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
        <p className={styles.note}>
          Sample content: every title, name and number is made up. Pictures: official Valve screenshots, standing in for
          frames from real demos.
        </p>
      </div>
    </footer>
  )
}
