import { useCallback } from 'react'
import { useAdapter } from '../../data/hooks'
import type { Match } from '../../domain/types'

/** Takes a match off the new ones once the player looks at it. If that does not save, it is new again next time. */
export function useMarkSeen() {
  const adapter = useAdapter()
  return useCallback(
    (match: Match) => {
      if (match.isNew) adapter.markSeen(match.id).catch(() => {})
    },
    [adapter],
  )
}
