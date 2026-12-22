import { useLocation, useNavigate } from 'react-router-dom'
import { pathTo } from '../app/features'
import { useSessionState } from '../app/session'
import { useAdapter } from '../data/hooks'
import type { Creator } from '../domain/types'
import { Button, type ButtonSize } from '../ui/Button'
import { useSwitch } from './useSwitch'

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
  const [following, set] = useSwitch({ of: creator.id, server: creator.following, change: (on) => adapter.setFollowing(creator.id, on) })

  const toggle = () => {
    if (!session) {
      navigate(`${pathTo('sign-in') ?? '/'}?next=${encodeURIComponent(location.pathname)}`)
      return
    }
    set(!following)
  }

  return (
    <Button
      size={size}
      block={block}
      aria-pressed={following}
      aria-label={`${following ? 'Following' : 'Follow'} ${creator.name}`}
      onClick={toggle}
    >
      {following ? 'Following' : 'Follow'}
    </Button>
  )
}
