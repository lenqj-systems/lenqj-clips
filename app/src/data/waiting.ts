import { useEffect, useSyncExternalStore } from 'react'

/** How many answers the page on screen is waiting for. */
let waiting = 0
const watchers = new Set<() => void>()

function change(by: 1 | -1) {
  waiting += by
  watchers.forEach((tell) => tell())
}

function watch(tell: () => void) {
  watchers.add(tell)
  return () => {
    watchers.delete(tell)
  }
}

/** While `on`, the page is waiting for one more thing. */
export function useWaiting(on: boolean) {
  useEffect(() => {
    if (!on) return
    change(1)
    return () => change(-1)
  }, [on])
}

/** Whether anything on the page is still on its way. */
export function useIsWaiting(): boolean {
  return useSyncExternalStore(watch, () => waiting > 0)
}
