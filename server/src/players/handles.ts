/**
 * A player's page sits at the root of the site, as in clips.lenqj.ro/frostbyte, so a handle cannot be one of the
 * site's own first words. A test compares this list with the site's pages.
 */
const RESERVED = new Set([
  // the site's pages
  'claim', 'clips', 'community', 'connect', 'creators', 'p', 'plays', 'premium', 'settings', 'sign-in', 'sign-out', 'stats', 'studio', 'team',
  // the server's own addresses, and the site's files
  'api', 'assets', 'auth', 'media', 'sample', 'worker',
  // words that would pass for the site speaking
  'about', 'admin', 'contact', 'help', 'home', 'legal', 'lenqj', 'login', 'logout', 'moderator', 'news', 'official', 'privacy', 'search', 'security', 'signup', 'staff', 'status', 'support', 'terms', 'www',
])

const LONGEST = 24

export function isReserved(handle: string): boolean {
  return RESERVED.has(handle)
}

/** "✪ Frost_Byte.gg" → "frost-byte-gg". A name with nothing to keep becomes "player". */
export function handleFrom(name: string): string {
  const plain = name
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, LONGEST)
    .replace(/^-+|-+$/g, '')
  return plain.length >= 2 ? plain : 'player'
}

/** The first free handle for a name: "frostbyte", then "frostbyte-2", "frostbyte-3"... */
export function freeHandle(name: string, taken: (handle: string) => boolean): string {
  const base = handleFrom(name)
  let handle = base
  for (let n = 2; isReserved(handle) || taken(handle); n += 1) handle = `${base}-${n}`
  return handle
}
