import { useCallback, useSyncExternalStore } from 'react'

/** Whether a media query matches, kept in step with the window. */
export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const list = window.matchMedia(query)
      list.addEventListener('change', onChange)
      return () => list.removeEventListener('change', onChange)
    },
    [query],
  )
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => false,
  )
}

/** The phone layout: one column, bottom tab bar, sheets for menus. */
export const PHONE = '(max-width: 720px)'

export function usePhone(): boolean {
  return useMediaQuery(PHONE)
}

/** The desktop layout with less room than it was drawn for: a tablet held upright, half a laptop's screen. */
export const NARROW = '(max-width: 1000px)'

export function useNarrow(): boolean {
  return useMediaQuery(NARROW)
}
