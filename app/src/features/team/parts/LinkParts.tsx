import { providers } from '../../../config/providers'
import type { TeamPlay } from '../../../domain/teammates'
import type { ProviderId } from '../../../domain/types'
import { PageMessage } from '../../../parts/PageMessage'
import { Button } from '../../../ui/Button'
import { CardGrid } from '../../../ui/CardGrid'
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
  className?: string | undefined
}

/** A link page's plays, as their 9:16 cards. */
export function LinkPlays({ plays, label, own = true, facts, onOpen, className }: LinkPlaysProps) {
  if (plays.length === 0) return null
  return (
    <CardGrid columns={3} label={label} className={className}>
      {plays.map((play, index) => (
        <PlayCard key={play.id} play={play} facts={facts(play)} frame={own ? 'own' : 'none'} onOpen={() => onOpen(index)} />
      ))}
    </CardGrid>
  )
}

/** A link whose code matches nothing. */
export function BrokenLink({ ask }: { ask: string }) {
  return <PageMessage title="This link doesn’t work" line={ask} />
}
