import { useCallback, useEffect, useRef } from 'react'

/** How long after a press the block still takes the focus back. */
const HOLD_MS = 15_000

/**
 * A block whose controls change once pressed (Link becomes Linked, Post becomes Posting): call
 * `arm` in the press, and if the pressed control then goes away or turns off, the focus lands on
 * the block instead of falling back to the page, where Escape and the arrows would reach the
 * viewer behind it. Put the returned ref on the block, with tabIndex={-1}.
 */
export function useKeepFocus<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  const armedAt = useRef(0)

  useEffect(() => {
    const block = ref.current
    if (!block) return
    const check = () => {
      if (!armedAt.current) return
      const active = document.activeElement
      // A control that turns off loses the focus a moment later, so it counts as lost already.
      const lost = !active || active === document.body || (block.contains(active) && active.matches(':disabled'))
      if (Date.now() - armedAt.current > HOLD_MS || (!lost && !block.contains(active))) armedAt.current = 0
      else if (lost) {
        armedAt.current = 0
        block.focus({ preventScroll: true })
      }
    }
    const observer = new MutationObserver(check)
    observer.observe(block, { subtree: true, childList: true, attributes: true, attributeFilter: ['disabled'] })
    return () => observer.disconnect()
  }, [])

  const arm = useCallback(() => {
    armedAt.current = Date.now()
  }, [])

  return [ref, arm] as const
}
