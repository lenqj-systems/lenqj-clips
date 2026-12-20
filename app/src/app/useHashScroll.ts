import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'

/** Scrolls to the place the address names (/#clips) once the page has drawn it. */
export function useHashScroll(ready = true) {
  const { hash, key } = useLocation()
  useEffect(() => {
    if (!ready || !hash) return
    document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView({ block: 'start' })
  }, [ready, hash, key])
}
