import { features } from '../../app/features'

/**
 * The first part of every fixed address ("community", "plays", "settings", "p", "sign-in"...): the site's own
 * words, which no player can have as their handle. They come from the page list, so a new page reserves its
 * word by being added there.
 */
export function reservedHandles(): ReadonlySet<string> {
  const words = new Set<string>()
  for (const feature of features.list()) {
    const first = feature.path.split('/').find(Boolean)
    if (first && !first.startsWith(':')) words.add(first.toLowerCase())
  }
  return words
}

/** Whether a handle is one of the site's own words, whatever its case. */
export function isReservedHandle(handle: string): boolean {
  return reservedHandles().has(handle.toLowerCase())
}
