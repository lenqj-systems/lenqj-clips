import { destinations } from '../config/destinations'
import { useAdapter } from '../data/hooks'
import { useSwitch } from './useSwitch'

/** Whether a montage is posted, and the way to post it or take it back. */
export function usePosted(montageId: string, posted: boolean) {
  const adapter = useAdapter()
  const [on, set] = useSwitch({ of: montageId, server: posted, change: (next) => adapter.setMontagePosted(montageId, next) })
  return [on, () => set(!on)] as const
}

/** The line under the buttons: private until posted. */
export function postedLine(posted: boolean): string {
  const community = destinations.get('community')
  return posted ? community.after : community.before
}
