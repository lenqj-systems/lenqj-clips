import { useHref } from 'react-router-dom'

export interface PublicAddress {
  /** The whole link, to copy. */
  url: string
  /** The link as people read it, without "https://": "clips.lenqj.ro/p/p6". */
  label: string
}

/** The full address of a page of this site, on whatever domain it is opened from. */
export function usePublicAddress(path: string | undefined): PublicAddress | undefined {
  const href = useHref(path ?? '/')
  if (!path) return undefined
  const url = new URL(href, window.location.origin)
  return { url: url.href, label: `${url.host}${url.pathname === '/' ? '' : url.pathname}` }
}
