import { useSessionState } from '../app/session'
import { useSignInHere } from '../app/useSignInHere'
import { useAdapter } from '../data/hooks'
import type { Creator } from '../domain/types'
import { Button, ButtonLink, type ButtonSize } from '../ui/Button'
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
  const signInHere = useSignInHere()
  const [following, set] = useSwitch({ of: creator.id, server: creator.following, change: (on) => adapter.setFollowing(creator.id, on) })

  if (!session) {
    return (
      <ButtonLink to={signInHere} size={size} block={block} aria-label={`Follow ${creator.name}, sign in first`}>
        Follow
      </ButtonLink>
    )
  }

  return (
    <Button
      size={size}
      block={block}
      aria-pressed={following}
      aria-label={`${following ? 'Following' : 'Follow'} ${creator.name}`}
      onClick={() => set(!following)}
    >
      {following ? 'Following' : 'Follow'}
    </Button>
  )
}
