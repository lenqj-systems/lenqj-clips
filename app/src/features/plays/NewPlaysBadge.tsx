import { useLibrary } from '../../data/hooks'
import { newPlayCount } from '../../domain/library'
import { CountBadge } from '../../ui/CountBadge'

/** The red count on My plays: plays the server cut that the player has not opened yet. */
export function NewPlaysBadge({ className }: { className?: string }) {
  const { data } = useLibrary()
  const count = data ? newPlayCount(data.matches) : 0
  return <CountBadge count={count} said={`${count} new`} className={className} />
}
