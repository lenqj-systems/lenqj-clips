import { useState } from 'react'
import { destinations } from '../config/destinations'
import { useAdapter } from '../data/hooks'

/**
 * Whether a montage is posted, changed at once on screen and then on the server.
 * The server's answer wins when it arrives.
 */
export function usePosted(montageId: string, serverPosted: boolean) {
  const adapter = useAdapter()
  const [state, setState] = useState({ server: serverPosted, posted: serverPosted })
  if (state.server !== serverPosted) setState({ server: serverPosted, posted: serverPosted })

  const toggle = () => {
    const next = !state.posted
    setState((was) => ({ ...was, posted: next }))
    adapter.setMontagePosted(montageId, next).catch(() => setState((was) => ({ ...was, posted: !next })))
  }

  return [state.posted, toggle] as const
}

/** The line under the buttons: private until posted. */
export function postedLine(posted: boolean): string {
  const community = destinations.get('community')
  return posted ? community.after : community.before
}
