import { useEffect } from 'react'

/**
 * "My plays – LENQJ" in the browser tab. An empty title shows "LENQJ" alone. `undefined` changes
 * nothing, so a page still loading keeps the title its route already set.
 */
export function usePageTitle(title: string | undefined) {
  useEffect(() => {
    if (title === undefined) return
    document.title = title ? `${title} – LENQJ` : 'LENQJ'
  }, [title])
}
