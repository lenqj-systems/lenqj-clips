import { useState } from 'react'
import { useFailed } from './useFailed'

interface SwitchOptions {
  /** Whose switch it is, where one component moves from one thing to the next: the video's id. */
  of?: string
  /** Where the server has it. */
  server: boolean
  change: (on: boolean) => Promise<unknown>
  /** What to say when it doesn't go through. */
  otherwise?: string
}

/**
 * Something the player turns on or off and the server keeps: following, +rep, posted, a setting. It
 * moves on screen at once and the server's answer wins when it arrives; if the server doesn't take it,
 * it goes back and the player is told why.
 */
export function useSwitch({ of = '', server, change, otherwise = 'That didn’t work. Try again.' }: SwitchOptions) {
  const failed = useFailed()
  const [state, setState] = useState({ of, server, on: server })
  if (state.of !== of || state.server !== server) setState({ of, server, on: server })

  const set = (on: boolean) => {
    setState((was) => ({ ...was, on }))
    change(on).catch((error: unknown) => {
      setState((was) => (was.of === of ? { ...was, on: !on } : was))
      failed(otherwise)(error)
    })
  }

  return [state.on, set] as const
}
