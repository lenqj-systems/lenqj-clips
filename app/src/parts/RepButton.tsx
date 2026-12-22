import { useSessionState } from '../app/session'
import { useSignInHere } from '../app/useSignInHere'
import { useAdapter } from '../data/hooks'
import { compact } from '../domain/format'
import type { Clip } from '../domain/types'
import { Button, ButtonLink, type ButtonSize } from '../ui/Button'
import { cx } from '../ui/cx'
import styles from './RepButton.module.css'
import { useSwitch } from './useSwitch'

interface RepButtonProps {
  clip: Pick<Clip, 'id' | 'rep' | 'creator'>
  /** Whether the player gave their +rep, as the server last said. */
  given: boolean
  size?: ButtonSize
  block?: boolean
  className?: string
}

/**
 * The one reaction: "+rep 61K". Given, it fills with Bone Ink; pressed again it is taken back.
 * On the player's own clip it is only the count, and a visitor signs in first and comes back.
 */
export function RepButton({ clip, given, size = 'md', block, className }: RepButtonProps) {
  const adapter = useAdapter()
  const { session } = useSessionState()
  const signInHere = useSignInHere()
  const [on, set] = useSwitch({ of: clip.id, server: given, change: (next) => adapter.social.setRep(clip.id, next) })

  const shown = clip.rep + (on === given ? 0 : on ? 1 : -1)
  const amount = compact(shown)
  const number = <span className="num">{amount}</span>

  if (session?.player.id === clip.creator.id) {
    return (
      <span className={cx(styles.count, size === 'sm' && styles.sm, className)}>
        +rep {number}
      </span>
    )
  }

  if (!session) {
    return (
      <ButtonLink to={signInHere} size={size} block={block} className={className} aria-label={`+rep ${amount}, sign in to give yours`}>
        +rep {number}
      </ButtonLink>
    )
  }

  return (
    <Button size={size} block={block} aria-pressed={on} className={className} onClick={() => set(!on)}>
      +rep {number}
    </Button>
  )
}
