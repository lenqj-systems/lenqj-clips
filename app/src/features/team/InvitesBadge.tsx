import { count } from '../../domain/format'
import { CountBadge } from '../../ui/CountBadge'
import { useInvites } from './hooks'

/** The red count on Team: teams that asked the player in, while they have none. */
export function InvitesBadge({ className }: { className?: string }) {
  const { data: invites = [] } = useInvites()
  return <CountBadge count={invites.length} said={count(invites.length, 'invite')} className={className} />
}
