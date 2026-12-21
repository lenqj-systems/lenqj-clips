import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { pathTo } from '../../../app/features'
import { useSessionState } from '../../../app/session'
import { useAdapter } from '../../../data/hooks'
import { compact } from '../../../domain/format'
import type { Clip } from '../../../domain/types'
import { Button, type ButtonSize } from '../../../ui/Button'
import { cx } from '../../../ui/cx'
import styles from './RepButton.module.css'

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
  const navigate = useNavigate()
  const location = useLocation()
  const [state, setState] = useState({ server: given, on: given })
  if (state.server !== given) setState({ server: given, on: given })

  const shown = clip.rep + (state.on === state.server ? 0 : state.on ? 1 : -1)
  const number = <span className="num">{compact(shown)}</span>

  if (session?.player.id === clip.creator.id) {
    return (
      <span className={cx(styles.count, size === 'sm' && styles.sm, className)}>
        +rep {number}
      </span>
    )
  }

  const toggle = () => {
    if (!session) {
      navigate(`${pathTo('sign-in') ?? '/'}?next=${encodeURIComponent(location.pathname)}`)
      return
    }
    const next = !state.on
    setState((was) => ({ ...was, on: next }))
    adapter.social.setRep(clip.id, next).catch(() => setState((was) => ({ ...was, on: !next })))
  }

  return (
    <Button size={size} block={block} aria-pressed={session ? state.on : undefined} className={className} onClick={toggle}>
      +rep {number}
    </Button>
  )
}
