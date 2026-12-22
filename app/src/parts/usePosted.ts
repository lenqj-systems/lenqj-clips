import { destinations } from '../config/destinations'
import { useAdapter } from '../data/hooks'
import type { DownloadTarget } from '../domain/types'
import { useSwitch } from './useSwitch'

/** Whether one of the player's videos is posted, and the way to post it or take it back. */
export function usePosted(target: DownloadTarget, posted: boolean) {
  const { sharing } = useAdapter()
  const change = (on: boolean) => (on ? sharing.publish(target) : sharing.unpublish(target))
  const [on, set] = useSwitch({ of: target.id, server: posted, change })
  return [on, () => set(!on)] as const
}

/** The line under the buttons: private until posted. */
export function postedLine(posted: boolean): string {
  const community = destinations.get('community')
  return posted ? community.after : community.before
}
