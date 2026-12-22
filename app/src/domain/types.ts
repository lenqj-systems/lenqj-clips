/**
 * The platform's data, independent of where it comes from (the sample adapter today, the server later).
 *
 * Ids are plain strings on purpose: a new game, map, play kind, source or output format is a
 * configuration entry (see src/config), never a change to these types.
 */

export type GameId = string
export type MapId = string
export type PlayKindId = string
/** Where a match was played: 'premier', 'faceit', 'scrim'. */
export type SourceId = string
/** An output format of a video: 'wide' (16:9), 'tall' (9:16). */
export type FormatId = string
/** A way to sign in: 'steam', 'faceit'. */
export type ProviderId = string

/** A picture as the server sends it: a frame cut from a demo, or a sample stand-in. */
export interface Picture {
  src: string
  /** CSS object-position: the part of the frame that stays in view when it is cropped. */
  focus?: string
  /** How far to zoom into `focus`; 1 means not at all. */
  zoom?: number
  /** What the frame shows, for screen readers. Leave it out when the caption next to it says it. */
  alt?: string
}

/** Where a finished video can be watched, by format. Sample content has none: a frame stands in. */
export type VideoFiles = Readonly<Partial<Record<FormatId, string>>>

export interface Player {
  id: string
  name: string
  avatar?: Picture
}

export interface Session {
  player: Player
  /** The accounts this player linked, so matches come in on their own. */
  linked: readonly ProviderId[]
}

export interface Score {
  us: number
  them: number
}

/** What a demo carries about the player. A game that does not record a stat leaves it out. */
export interface MatchStats {
  kills: number
  deaths: number
  assists?: number
  adr?: number
  headshotKills?: number
  kast?: number
  rating?: number
}

export interface Montage {
  id: string
  matchId: string
  durationSec: number
  playIds: readonly string[]
  posted: boolean
  /** Cut to a track, and not only joined. */
  music?: boolean
  picture: Picture
  video?: VideoFiles
}

export interface Match {
  id: string
  gameId: GameId
  mapId: MapId
  sourceId: SourceId
  /** When the match was played: an ISO time, or an ISO date when only the day is known. */
  playedOn: string
  score: Score
  stats: MatchStats
  playIds: readonly string[]
  montage?: Montage
  /** A teammate's name when they uploaded the demo instead of the player. */
  uploadedBy?: string
  /** True until the player has looked at the plays the server just cut. */
  isNew: boolean
  picture: Picture
}

export interface Play {
  id: string
  matchId: string
  gameId: GameId
  mapId: MapId
  /** What the card's tag reads: "Ace", "4K", "1v3". */
  tag: string
  /** The play kinds it counts under, for the filters. */
  kinds: readonly PlayKindId[]
  title: string
  round: number
  weapon: string
  kills: number
  durationSec: number
  picture: Picture
  video?: VideoFiles
  /** The single best play of its match. */
  best: boolean
}

/** Why a demo cannot become plays: a wrong file, someone else's match, or one the player already has. */
export type DemoRefusal = 'not-a-demo' | 'not-in-demo' | 'already-here'

/** Where a demo is on its way from the player's computer to plays. */
export type DemoStatus =
  /** Picked, and next to upload once the one before it is up. */
  | { kind: 'queued' }
  | { kind: 'uploading'; progress: number }
  /** The upload broke off. Adding the same file again carries on from there. */
  | { kind: 'stopped'; progress: number }
  /** In line behind this many other demos. */
  | { kind: 'waiting'; ahead: number }
  /** Being read for plays; `at` is left out when the server cannot tell how far it is. */
  | { kind: 'finding'; at?: { round: number; rounds: number } }
  /** Its plays are being made into videos, one by one. */
  | { kind: 'cutting'; play: number; plays: number }
  | { kind: 'montage' }
  | { kind: 'rejected'; reason: DemoRefusal }
  /** Our side broke down, not the demo: it can be tried again without a new upload. */
  | { kind: 'failed' }
  | { kind: 'ready'; matchId: string }

export interface Demo {
  id: string
  fileName: string
  sizeBytes: number
  /** ISO time the player added it. */
  addedAt: string
  /** What the server has read from the demo so far. */
  match?: { gameId: GameId; mapId: MapId; sourceId: SourceId; score: Score }
  status: DemoStatus
}

export interface Library {
  /** Newest first. */
  matches: readonly Match[]
  plays: Readonly<Record<string, Play>>
}

export interface Creator {
  id: string
  name: string
  avatar?: Picture
  followers: number
  /** What they are known for: "Fragmovies", "Clutches". */
  focus?: string
  /** Whether the signed-in player follows them. */
  following: boolean
}

export type ClipKind = 'clip' | 'fragmovie'

export interface Clip {
  id: string
  kind: ClipKind
  title: string
  creator: Creator
  gameId: GameId
  /** The map it was played on, when the server knows it. */
  mapId?: MapId
  views: number
  rep: number
  durationSec: number
  picture: Picture
  video?: VideoFiles
  /** ISO time it was posted. */
  postedAt: string
}

export type TrendingPeriod = 'day' | 'week' | 'month'

export interface CommunityFeed {
  trending: readonly Clip[]
  fragmovies: readonly Clip[]
  fresh: readonly Clip[]
  creators: readonly Creator[]
}

/** What anyone may know of a match with something posted from it: not the player's own numbers. */
export type PublicMatch = Omit<Match, 'stats' | 'uploadedBy' | 'isNew'>

/** A player's demo shown on the homepage as the promise: one demo, its plays and its montage. */
export interface Showcase {
  player: Player
  match: PublicMatch
  plays: readonly Play[]
}

export type DownloadTarget = { kind: 'play'; id: string } | { kind: 'montage'; id: string }

export type DownloadResult = { kind: 'ready'; url: string } | { kind: 'sample' }
