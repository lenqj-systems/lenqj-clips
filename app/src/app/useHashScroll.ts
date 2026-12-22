import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'

interface HashScrollOptions {
  /** Whether the page has drawn its places yet. */
  ready?: boolean
  /** The place to go to when the one in the address isn't there: a section with nothing in it yet. */
  otherwise?: string
}

/** Scrolls to the place the address names (/#clips) once the page has drawn it. */
export function useHashScroll({ ready = true, otherwise }: HashScrollOptions = {}) {
  const { hash, key } = useLocation()
  useEffect(() => {
    if (!ready || !hash) return
    const place = document.getElementById(decodeURIComponent(hash.slice(1))) ?? (otherwise ? document.getElementById(otherwise) : null)
    place?.scrollIntoView({ block: 'start' })
  }, [ready, hash, key, otherwise])
}
