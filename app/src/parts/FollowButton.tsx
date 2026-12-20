import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { pathTo } from '../app/features'
import { useSessionState } from '../app/session'
import { useAdapter } from '../data/hooks'
import type { Creator } from '../domain/types'
import { Button, type ButtonSize } from '../ui/Button'

interface FollowButtonProps {
  creator: Creator
  size?: ButtonSize
  block?: boolean
}

/** Follow a creator. A visitor signs in first and comes back here. */
export function FollowButton({ creator, size = 'sm', block }: FollowButtonProps) {
  const adapter = useAdapter()
  const { session } = useSessionState()
  const navigate = useNavigate()
  const location = useLocation()
  const [state, setState] = useState({ server: creator.following, on: creator.following })
  if (state.server !== creator.following) setState({ server: creator.following, on: creator.following })

  const toggle = () => {
    if (!session) {
      navigate(`${pathTo('sign-in') ?? '/'}?next=${encodeURIComponent(location.pathname)}`)
      return
    }
    const next = !state.on
    setState((was) => ({ ...was, on: next }))
    adapter.setFollowing(creator.id, next).catch(() => setState((was) => ({ ...was, on: !next })))
  }

  return (
    <Button
      size={size}
      block={block}
      aria-pressed={state.on}
      aria-label={`${state.on ? 'Following' : 'Follow'} ${creator.name}`}
      onClick={toggle}
    >
      {state.on ? 'Following' : 'Follow'}
    </Button>
  )
}
