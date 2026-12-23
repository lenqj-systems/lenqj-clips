import { pathTo } from '../../../app/features'
import { useSessionState } from '../../../app/session'
import { ButtonLink } from '../../../ui/Button'
import { Empty } from '../../../ui/Empty'

/** Where nobody has posted yet: what will be here and, for a player, the way to be the first. */
export function PostOne() {
  const { session } = useSessionState()
  const plays = pathTo('plays')
  return (
    <Empty line="Post a play and it shows up here.">
      {session && plays && (
        <ButtonLink to={plays} variant="next">
          Go to My plays
        </ButtonLink>
      )}
    </Empty>
  )
}
