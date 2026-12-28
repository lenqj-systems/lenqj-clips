import type { Team, TeamMatch } from '../../domain/team'
import type { Library, Match, Picture } from '../../domain/types'

/**
 * The server's answers where they differ from what the screens get, and its refusals. The server imports
 * this file for its own types, so the two cannot drift apart.
 */

/** A match with no plays has no frame of its own: the adapter shows its map instead. */
export type WireMatch = Omit<Match, 'picture'> & { picture?: Picture }

export interface WireLibrary {
  matches: readonly WireMatch[]
  plays: Library['plays']
}

/** A team's match shows its map too, while there is no play to show. */
export type WireTeamMatch = Omit<TeamMatch, 'picture'> & { picture?: Picture }
export type WireTeam = Omit<Team, 'matches'> & { matches: readonly WireTeamMatch[] }

/** Something that is on or off: a posted video, a followed player, a +rep. Asked for and sent the same way. */
export interface WireSwitch {
  on: boolean
}

/** Why the server said no. The site puts it into words. */
export type RefusalCode =
  | 'sign-in'
  | 'not-found'
  | 'invalid'
  | 'wrong-origin'
  | 'too-fast'
  // what the player asks us to make: demos to read, montages to join
  | 'demo-too-big'
  | 'too-many-demos'
  | 'full'
  | 'wrong-offset'
  | 'part-too-big'
  | 'broken-off'
  | 'not-uploading'
  | 'started'
  | 'not-failed'
  | 'too-many-montages'
  // the community
  | 'own-video'
  /** A team montage waits for everyone in it to have their plays; comes with their names. */
  | 'team-waits'
  // teams
  | 'in-a-team'
  | 'team-full'
  /** The invite was made for another account. */
  | 'not-yours'
  /** The server's own fault. */
  | 'broken'

/** The body of every refusal; a code may bring details along ({ limit: 5 }). */
export interface WireRefusal {
  error: { code: RefusalCode } & Readonly<Record<string, unknown>>
}
