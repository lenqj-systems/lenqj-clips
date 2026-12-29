/**
 * Stats: the player's numbers across their matches, one match in depth, where they kill and die,
 * their aim, and their friends compared. The server reads all of it from demos; screens only show it.
 * Every number is per game: a CS2 rating never mixes with another game's.
 */
import { outcomeOf } from './outcome.ts'
import type { GameId, MapId, Match, Player } from './types'

// ------------------------------------------------------------------ a stretch of matches

/** The headline numbers of a stretch of matches. A number the demos do not carry is left out. */
export interface Summary {
  matches: number
  rounds: number
  /** Rating per round played, so a long match counts for more than a short one. */
  rating?: number
  kd: number
  /** Damage per round. */
  adr?: number
  /** Share of kills that were headshots, 0–100. */
  headshots?: number
  /** Share of matches won, 0–100. */
  winRate: number
}

export type SummaryMeasure = 'rating' | 'kd' | 'adr' | 'headshots' | 'winRate' | 'matches'

/** What the numbers of a stretch are made from. */
type Played = Pick<Match, 'score' | 'stats'>

const total = (matches: readonly Played[], read: (match: Played) => number) => matches.reduce((sum, match) => sum + read(match), 0)
const roundsOf = (match: Played) => match.score.us + match.score.them

/** Whether the player's side won the match. */
export function won(match: Pick<Match, 'score'>): boolean {
  return outcomeOf(match.score) === 'win'
}

/** The headline numbers of these matches, or undefined for none. */
export function summarize(matches: readonly Played[]): Summary | undefined {
  if (matches.length === 0) return undefined
  const rounds = total(matches, roundsOf)
  const kills = total(matches, (m) => m.stats.kills)
  const deaths = total(matches, (m) => m.stats.deaths)
  const all = (read: (match: Played) => number | undefined) => matches.every((m) => read(m) !== undefined)
  const perRound = (read: (match: Played) => number | undefined) =>
    all(read) && rounds > 0 ? total(matches, (m) => (read(m) ?? 0) * roundsOf(m)) / rounds : undefined

  const summary: Summary = {
    matches: matches.length,
    rounds,
    kd: kills / Math.max(1, deaths),
    winRate: (matches.filter(won).length / matches.length) * 100,
  }
  const rating = perRound((m) => m.stats.rating)
  const adr = perRound((m) => m.stats.adr)
  if (rating !== undefined) summary.rating = rating
  if (adr !== undefined) summary.adr = adr
  if (all((m) => m.stats.headshotKills) && kills > 0) summary.headshots = (total(matches, (m) => m.stats.headshotKills ?? 0) / kills) * 100
  return summary
}

/** The newest `size` matches against the `size` before them, once there are that many. Matches come newest first. */
export function recentChange(matches: readonly Played[], size = 10): { size: number; last: Summary; previous: Summary } | undefined {
  if (matches.length < size * 2) return undefined
  const last = summarize(matches.slice(0, size))
  const previous = summarize(matches.slice(size, size * 2))
  return last && previous ? { size, last, previous } : undefined
}

/** A summary's value for a measure. */
export function measureOf(summary: Summary, measure: SummaryMeasure): number | undefined {
  return measure === 'matches' ? summary.matches : summary[measure]
}

// ------------------------------------------------------------------ overview

export interface MapRecord {
  mapId: MapId
  matches: number
  won: number
  lost: number
}

export interface WeaponKills {
  weapon: string
  kills: number
}

export type TrustLevel = 'low' | 'fair' | 'good' | 'high'

/** The levels in order, for the meter. */
export const TRUST_LEVELS: readonly TrustLevel[] = ['low', 'fair', 'good', 'high']

/**
 * How trustworthy the player looks in their demos. Our estimate: Valve does not publish its own.
 * Linking Steam would add account age, bans and hours played.
 */
export interface TrustEstimate {
  level: TrustLevel
  matchesFinished: number
  matchesPlayed: number
  teamkills: number
  /** Damage done to teammates, on average a match. */
  teamDamagePerMatch: number
  afkRounds: number
}

/** The player's numbers in one game, across every match the server has read. */
export interface StatsOverview {
  gameId: GameId
  /** The matches counted, newest first: ids into the library. */
  matchIds: readonly string[]
  summary: Summary
  /** The newest ten matches against the ten before, once there are twenty. */
  change?: { size: number; last: Summary; previous: Summary }
  /** Most played first. */
  maps: readonly MapRecord[]
  /** Kills per weapon, in the game's order; weapons with none are left out. */
  weapons: readonly WeaponKills[]
  /** Left out when the demos cannot tell all of it. */
  trust?: TrustEstimate
  /** Best plays first, then the most kills: the overview shows a few. */
  bestPlayIds: readonly string[]
}

// ------------------------------------------------------------------ one match

export interface RoundRecord {
  won: boolean
  /** The player's kills in the round. */
  kills: number
}

/** A scoreboard row. A number the demo does not carry is left out. */
export interface ScoreboardRow {
  name: string
  /** The signed-in player's own row. */
  you: boolean
  kills: number
  deaths: number
  assists?: number
  adr?: number
  /** Share of kills that were headshots, 0–100. */
  headshots?: number
  kast?: number
  rating?: number
}

export interface MatchStatsDetail {
  matchId: string
  /** Every round in order. Which round holds a play comes from the play itself. */
  rounds: readonly RoundRecord[]
  /** Most kills first. */
  team: readonly ScoreboardRow[]
  opponents: readonly ScoreboardRow[]
}

// ------------------------------------------------------------------ positions

export type Side = 'T' | 'CT'
export type MarkKind = 'kill' | 'death'

/** One area of a map: the player's kills and deaths there, and the plays made there. */
export interface AreaRecord {
  /** The area's id in the map's plan (config), when the map has one. */
  zoneId: string
  name: string
  kills: number
  deaths: number
  playIds: readonly string[]
}

/** One kill or death, placed on the map's plan in % of its width and height. */
export interface PositionMark {
  x: number
  y: number
  side: Side
  kind: MarkKind
  zoneId: string
}

export interface PositionsMap {
  mapId: MapId
  matches: number
  /** The matches a map needs before it shows where the player kills. */
  needed: number
  /** Present once the map has its matches and the server has placed them. */
  areas?: readonly AreaRecord[]
  marks?: readonly PositionMark[]
}

export interface PositionsData {
  gameId: GameId
  /** Most played first. */
  maps: readonly PositionsMap[]
}

// ------------------------------------------------------------------ aim

export type AimMeasure = 'reaction' | 'placement' | 'firstBullet' | 'spray' | 'strafing'

export interface ReactionBin {
  /** Milliseconds; open-ended at the fast and slow ends. */
  from?: number
  to?: number
  duels: number
}

export interface AimData {
  gameId: GameId
  /** Duels read: the reaction times come from them. */
  duels: number
  /** Each measure now and over the matches before, for the change. */
  measures: readonly { id: AimMeasure; value: number; previous?: number }[]
  /** The changes compare the last `changeSize` matches with as many before them; none until there are enough. */
  changeSize?: number
  /** Duels by reaction time, fastest first. */
  reactionBins: readonly ReactionBin[]
  medianMs: number
  /** Where enemies first showed up, in degrees from the crosshair: x to the right, y above. */
  placement: { medianDegrees: number; marks: readonly { x: number; y: number }[] }
  /** The plays where the player reacted quickest. */
  fastest: readonly { playId: string; reactionMs: number }[]
}

// ------------------------------------------------------------------ friends

export type FriendMeasure = 'rating' | 'kd' | 'adr' | 'headshots' | 'winRate' | 'reaction'

export interface FriendRecord {
  player: Player
  /** The signed-in player's own row. */
  you: boolean
  matches: number
  /** Matches played on the same side as the player, and how many of them were won. */
  together: number
  togetherWon: number
  values: Partial<Record<FriendMeasure, number>>
}

export interface FriendsData {
  gameId: GameId
  /** The player and the friends who follow them back. */
  friends: readonly FriendRecord[]
}
