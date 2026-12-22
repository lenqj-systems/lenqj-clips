import { Link, useMatch, useNavigate } from 'react-router-dom'
import { Button, ButtonLink } from '../ui/Button'
import { cx } from '../ui/cx'
import { Logo } from '../ui/logo/Logo'
import { Menu } from '../ui/Menu'
import { Avatar } from '../ui/Picture'
import { usePhone } from '../ui/useMediaQuery'
import { accountLinks, navFor, pathTo, signedInHome, visitorLinks } from './features'
import styles from './Header.module.css'
import { useSessionState } from './session'
import { useUpload } from './upload'
import { NavItem } from './NavItem'

export function Header() {
  const { session } = useSessionState()
  const phone = usePhone()
  const upload = useUpload()
  const signIn = pathTo('sign-in') ?? '/'
  const plays = pathTo('plays')
  const onSignIn = useMatch(signIn) !== null

  return (
    <header className={styles.header}>
      <div className={cx('page', styles.bar)}>
        <Link to={session ? signedInHome() : '/'} className={styles.logo} aria-label="LENQJ, home">
          <Logo height={phone ? 22 : 24} />
        </Link>

        {!phone && (
          <nav aria-label="Main" className={styles.nav}>
            {session
              ? navFor(true).map((feature) => (
                  <NavItem key={feature.id} feature={feature} className={styles.link}>
                    <span className={styles.label}>{feature.title}</span>
                    {feature.Badge && <feature.Badge />}
                  </NavItem>
                ))
              : visitorLinks().map((link) => (
                  <Link key={link.to} to={link.to} className={styles.link}>
                    <span className={styles.label}>{link.label}</span>
                  </Link>
                ))}
          </nav>
        )}

        <div className={styles.end}>
          <span className={styles.sample}>Sample content</span>
          {session ? (
            <>
              <Button variant="next" size="sm" icon="upload" onClick={upload.pick}>
                {phone ? 'Upload' : 'Upload a demo'}
              </Button>
              {!phone && <AccountMenu />}
            </>
          ) : onSignIn ? null : phone ? (
            <ButtonLink to={signIn} size="sm">
              Sign in
            </ButtonLink>
          ) : (
            <>
              <Link to={signIn} className={styles.signIn}>
                Sign in
              </Link>
              <ButtonLink
                to={plays ? `${signIn}?next=${encodeURIComponent(plays)}` : signIn}
                variant="next"
                size="sm"
                icon="upload"
              >
                Upload a demo
              </ButtonLink>
            </>
          )}
        </div>
      </div>
    </header>
  )
}

function AccountMenu() {
  const { session } = useSessionState()
  const navigate = useNavigate()
  if (!session) return null
  const { player } = session
  return (
    <Menu
      label={player.name}
      align="end"
      items={[
        ...accountLinks(player).map((link) => ({ id: link.id, label: link.label, onSelect: () => navigate(link.to) })),
        { id: 'sign-out', label: 'Sign out', onSelect: () => navigate(pathTo('sign-out') ?? '/') },
      ]}
      trigger={(props) => (
        <button type="button" {...props} className={styles.account} aria-label={`${player.name}, account`}>
          <Avatar name={player.name} picture={player.avatar} size={40} />
        </button>
      )}
    />
  )
}
