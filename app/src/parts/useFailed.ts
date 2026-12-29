import { useCallback } from 'react'
import { isRefused, type Reason, type Refused } from '../data/refused'
import { fileSize } from '../domain/format'
import { waitForPlays } from '../domain/teammates'
import { useNotice } from '../ui/notice'

/** What to tell the player, for the reasons that mean the same wherever they come up. */
const WORDS: { readonly [reason in Reason]?: (refused: Refused) => string } = {
  unreachable: () => 'Can’t connect right now. Try again in a moment.',
  'sign-in': () => 'You’re signed out. Sign in again.',
  'too-fast': () => 'That’s too many at once. Try again in a minute.',
  'demo-too-big': ({ details }) => `Demos can be up to ${fileSize(Number(details.maxBytes))}`,
  'too-many-demos': ({ details }) => `${String(details.limit)} demos at a time. Add more when one is done.`,
  'too-many-montages': ({ details }) => `${String(details.limit)} montages at a time. Make more when one is done.`,
  full: () => 'We’re out of room right now. Try again later.',
  'team-waits': ({ details }) => waitForPlays(details.names as readonly string[]),
  'in-a-team': () => 'You’re in a team already. Leave it first.',
  'team-full': () => 'The team is full',
  'not-yours': () => 'This invite is for someone else',
}

/**
 * Says at the bottom of the screen why something didn't happen, in the server's reason where that helps,
 * or else in the caller's own words: `save().catch(failed('That didn’t save. Try again.'))`.
 */
export function useFailed(): (otherwise: string) => (error: unknown) => void {
  const notice = useNotice()
  return useCallback(
    (otherwise) => (error) => notice((isRefused(error) ? WORDS[error.reason]?.(error) : undefined) ?? otherwise),
    [notice],
  )
}
