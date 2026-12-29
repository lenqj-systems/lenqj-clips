/**
 * What this build of the site offers.
 *
 * The sample build shows every approved screen on made-up data. The live build talks to the server and
 * offers only what the server can do: a part that is not in LIVE has no page, no link and no button.
 * When the server learns one, adding it to LIVE brings its screens back.
 */
export type Part =
  /** Everyone's plays from one demo, and the link that gives a teammate theirs. */
  | 'teammates'
  /** The player's team: its page, its stats, its montages. */
  | 'team'
  /** Montages the player puts together from their plays. */
  | 'studio'
  // Studio beyond joining plays that are there: each needs the game to record again, or music we may use
  /** A track filled with the player's plays. */
  | 'edits'
  /** Kills picked from one match. */
  | 'kills'
  /** How a video looks and sounds. */
  | 'looks'
  /** The skins videos show. */
  | 'loadout'
  | 'premium'
  /** Matches that come in on their own, and the message when their plays are ready. */
  | 'connect'
  | 'faceit'
  // Stats beyond the overview and the match page
  | 'positions'
  | 'aim'
  | 'friends'
  | 'trust'
  /** Longer videos players edited themselves. */
  | 'fragmovies'
  /** The week's challenge in Community. */
  | 'challenge'
  /** Posting to other sites, by hand or on its own. */
  | 'posting'
  /** The story card with the player's name and link on it. */
  | 'story'

/** True in the build that talks to the server (npm run build:live). */
export const live = import.meta.env.VITE_DATA === 'server'

const LIVE: ReadonlySet<Part> = new Set<Part>(['teammates', 'team', 'studio'])

/** Whether this build has the part. Something that belongs to no part is always there. */
export function offered(part: Part | undefined): boolean {
  return part === undefined || !live || LIVE.has(part)
}

/** The community's longer videos: what players edited themselves, or until then the montages we make. */
export const longVideos = offered('fragmovies') ? 'Fragmovies' : 'Montages'
