import { useEffect } from 'react'

/**
 * Runs `reset` when the browser's Back brings the page back exactly as it was left: from Steam's own sign-in
 * page, with the button still saying "Signing in…". `reset` must be stable.
 */
export function useBroughtBack(reset: () => void): void {
  useEffect(() => {
    const onShow = (event: PageTransitionEvent) => {
      if (event.persisted) reset()
    }
    window.addEventListener('pageshow', onShow)
    return () => window.removeEventListener('pageshow', onShow)
  }, [reset])
}
