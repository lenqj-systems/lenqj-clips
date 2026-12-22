/**
 * The community beyond the feed: what each clip gathered (+rep, comments), the week's top, the
 * challenge, and the public pages of creators and players. Ids stay plain strings, like the rest of
 * the domain, so a second game is configuration and not a change here.
 */
import type { TrustLevel } from './stats'
import type { Clip, Creator, GameId, Play, PlayKindId } from './types'

/** Someone the community shows: their name, portrait and followers. */
export type Person = Creator

/** A comment under a clip. */
export interface Comment {
  id: string
  author: Pick<Person, 'id' | 'name' | 'avatar'>
  text: string
  /** ISO time it was posted. */
  postedAt: string
}

/** One clip with what the community did with it. */
export interface ClipThread {
  /** Its +rep already counts the signed-in player's own. */
  clip: Clip
  /** Whether the signed-in player gave their +rep. */
  repGiven: boolean
  /** Newest first. */
  comments: readonly Comment[]
  /** More from whoever made it, newest first. */
  more: readonly Clip[]
}

/** A clip of this week and the kinds of play it counts under, for the week's top. */
export interface WeekClip {
  clip: Clip
  kinds: readonly PlayKindId[]
}

export interface WeekTop {
  /** Everything posted this week, highest +rep first. */
  clips: readonly WeekClip[]
  /** Last week's winners, one per kind of play. */
  lastWeek: readonly { playKind: PlayKindId; clip: Clip }[]
}

/** A challenge: one kind of play for a week, ranked by +rep. */
export interface Challenge {
  id: string
  /** The game whose plays can enter. */
  gameId: GameId
  title: string
  /** One sentence: what counts. */
  rule: string
  /** The kind of play that fits: the player's plays of this kind can enter. */
  playKind: PlayKindId
  /** ISO time it closes. */
  endsAt: string
  /** How many plays entered, the player's included. */
  entries: number
  /** The best entries so far, highest +rep first; the player's own comes first once entered. */
  top: readonly Clip[]
  /** The player's entry, once they entered. */
  entered?: { playId: string }
  /** The player's plays that fit, signed in; empty for a visitor. */
  fits: readonly Play[]
  /** The last challenge and who won it. */
  last: { title: string; winner: Person; clip: Clip }
}

/** What someone has won: a week's top for a kind of play (of a game), or a challenge. */
export type Win =
  | { kind: 'week'; gameId: GameId; playKind: PlayKindId; times: number }
  | { kind: 'challenge'; title: string; times: number }

/** A creator's public page. */
export interface CreatorPage {
  creator: Person
  wins: readonly Win[]
  /** Short clips, newest first. */
  clips: readonly Clip[]
  /** Longer videos: fragmovies and full highlights, newest first. */
  videos: readonly Clip[]
}

/** The numbers a player chose to show on their page. */
export interface ProfileStats {
  matches: number
  rating: number
  kd: number
  adr: number
  headshotPercent: number
  winPercent: number
}

/**
 * A player's public page: what they posted, and the parts they chose to show (on /settings/sharing).
 * A visitor gets only those parts; the player gets all of their own, and their page applies the choice.
 */
export interface PublicProfile {
  player: Person
  /** Their posted plays, as the community sees them; the clip's id is the play's. Newest first. */
  plays: readonly Clip[]
  /** Their posted montages; the clip's id is the montage's. Newest first. */
  montages: readonly Clip[]
  /** Left out when the player keeps their stats to themselves. */
  stats?: ProfileStats
  /** Our estimate from their demos; left out unless the player shows it. */
  trust?: TrustLevel
}

export interface SearchResults {
  query: string
  people: readonly Person[]
  clips: readonly Clip[]
}
