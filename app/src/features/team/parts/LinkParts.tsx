import type { ReactNode } from 'react'
import { providers } from '../../../config/providers'
import type { TeamPlay } from '../../../domain/teammates'
import type { ProviderId } from '../../../domain/types'
import { PageMessage } from '../../../parts/PageMessage'
import { Button } from '../../../ui/Button'
import { CardGrid } from '../../../ui/CardGrid'
import { cx } from '../../../ui/cx'
import { PlayCard } from '../../../ui/PlayCard'
import styles from '../LinkPage.module.css'

interface SignInButtonsProps {
  busy: ProviderId | null
  onSignIn: (provider: ProviderId) => void
  /** What signing in means for the plays. */
  note?: string
}

/** Every sign-in, the first one red: on a link page signing in is the one next step. */
export function SignInButtons({ busy, onSignIn, note }: SignInButtonsProps) {
  return (
    <div className={styles.signIn}>
      {providers.list().map((provider, index) => (
        <Button
          key={provider.id}
          variant={index === 0 ? 'next' : 'tonal'}
          block
          disabled={busy !== null}
          onClick={() => onSignIn(provider.id)}
        >
          {busy === provider.id ? 'Signing in…' : provider.signIn}
        </Button>
      ))}
      {note && <p className={styles.note}>{note}</p>}
    </div>
  )
}

interface LinkPlaysProps {
  plays: readonly TeamPlay[]
  label: string
  /** They are for whoever is looking, so they wear the off-white keyline. */
  own?: boolean
  /** Under each card: "Round 17" and "AK-47". */
  facts: (play: TeamPlay) => readonly string[]
  onOpen: (index: number) => void
}

/** The words and what to do, then the plays: beside them on a computer, under them on a phone. The next step is in sight on both. */
export function LinkPage({ children, ...plays }: LinkPlaysProps & { children: ReactNode }) {
  const hasPlays = plays.plays.length > 0
  return (
    <div className={cx('page', styles.page, hasPlays && styles.split)}>
      <div className={styles.text}>{children}</div>
      {hasPlays && <LinkPlays {...plays} />}
    </div>
  )
}

/** The plays as their 9:16 cards: three in a row, two larger. One alone is its whole 16:9 frame. */
function LinkPlays({ plays, label, own = true, facts, onOpen }: LinkPlaysProps) {
  const across = Math.min(3, plays.length)
  return (
    <CardGrid columns={across} phone={across} label={label} className={cx(styles.plays, across === 2 && styles.two)}>
      {plays.map((play, index) => (
        <PlayCard key={play.id} play={play} facts={facts(play)} frame={own ? 'own' : 'none'} wide={across === 1} onOpen={() => onOpen(index)} />
      ))}
    </CardGrid>
  )
}

/** A link whose code matches nothing. */
export function BrokenLink({ ask }: { ask: string }) {
  return <PageMessage title="This link doesn’t work" line={ask} />
}
