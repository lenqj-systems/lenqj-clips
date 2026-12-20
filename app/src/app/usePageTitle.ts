import { useEffect } from 'react'

/** "My plays · LENQJ" in the browser tab. */
export function usePageTitle(title: string | undefined) {
  useEffect(() => {
    document.title = title ? `${title} · LENQJ` : 'LENQJ'
  }, [title])
}
