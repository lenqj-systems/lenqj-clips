import { useEffect } from 'react'

/**
 * The Tab key reaches a card that is half out of its row, and the browser leaves it there. This brings it in
 * whole, beside the page's edge; what is in view already does not move.
 */
export function useFocusInView() {
  useEffect(() => {
    const bringIn = (event: FocusEvent) => {
      const at = event.target
      if (at instanceof Element && at.matches(':focus-visible')) at.scrollIntoView({ block: 'nearest', inline: 'nearest' })
    }
    document.addEventListener('focusin', bringIn)
    return () => document.removeEventListener('focusin', bringIn)
  }, [])
}
