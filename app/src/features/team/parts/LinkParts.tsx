import { providers } from '../../../config/providers'
import type { ProviderId } from '../../../domain/types'
import type { TeamPlay } from '../../../domain/team'
import { Button } from '../../../ui/Button'
import { cx } from '../../../ui/cx'
import { PlayCard } from '../../../ui/PlayCard'
import styles from '../LinkPage.module.css'

/** Every sign-in, the first one red: on a link page signing in is the one next step. */
export function SignInButtons({ busy, onSignIn, note }: { busy: ProviderId | null; onSignIn: (provider: ProviderId) => void; note: string }) {
  return (
    <div className={styles.signIn}>
      {providers.list().map((provider, index) => (
        <Button
          key={provider.id}
          variant={index === 0 ? 'next' : 'tonal'}
          size="lg"
          block
          disabled={busy !== null}
          onClick={() => onSignIn(provider.id)}
        >
          {busy === provider.id ? 'Signing in…' : provider.signIn}
        </Button>
      ))}
      <p className={styles.note}>{note}</p>
    </div>
  )
}

/** A link page's plays, as their 9:16 cards. */
export function LinkPlays({
  plays,
  label,
  facts,
  onOpen,
  className,
}: {
  plays: readonly TeamPlay[]
  label: string
  /** Under each card: "Round 17" and "AK-47". */
  facts: (play: TeamPlay) => readonly string[]
  onOpen: (index: number) => void
  className?: string
}) {
  if (plays.length === 0) return null
  return (
    <ul className={cx(styles.plays, className)} aria-label={label}>
      {plays.map((play, index) => (
        <li key={play.id}>
          <PlayCard play={play} facts={facts(play)} onOpen={() => onOpen(index)} />
        </li>
      ))}
    </ul>
  )
}

/** A link whose code matches nothing. */
export function BrokenLink({ ask }: { ask: string }) {
  return (
    <div className={cx('page', styles.page, styles.broken)}>
      <h1 className={cx('t-headline', styles.title)}>This link doesn’t work.</h1>
      <p className={styles.line}>{ask}</p>
    </div>
  )
}
