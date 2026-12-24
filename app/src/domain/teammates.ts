import type { DemoStatus, Match, Picture, Play, VideoFiles } from './types'

/**
 * Teammates' plays. A demo holds everyone who was in the match, so the server cuts the plays of the player's
 * teammates too; they stay private until each teammate signs in with the account in the demo. Teams, which last
 * from match to match, are in team.ts.
 *
 * The server goes by the same rules (server/src/team), so this file only imports types.
 */

/** A play by anyone in a team: the player's own or a teammate's. `by` is the name of who made it. */
export interface TeamPlay extends Play {
  by: string
}

/** A match as a page outside the player's library needs it: a claim or an invite. */
export type MatchFacts = Pick<Match, 'id' | 'gameId' | 'mapId' | 'sourceId' | 'playedOn' | 'score'>

// ---------------------------------------------------------------------------- one demo

/** One of the four other players of a demo. */
export interface MatchMate {
  name: string
  avatar?: Picture
  /** Has an account: their plays are theirs and they can post them. */
  onPlatform: boolean
  /** How many plays the demo has of them. Left out until the server has looked. */
  found?: number
  /** The ones that are ready, in round order. */
  plays: readonly TeamPlay[]
  /** The code of the link that gives them their plays, while they are not on the platform. */
  claimCode?: string
}

/** The montage cut from everyone's best plays of one demo. */
export interface DemoTeamMontage {
  id: string
  /** In round order: the player's own best plays and every teammate play. */
  playIds: readonly string[]
  durationSec: number
  picture: Picture
  /** Who has a play in it: the player first, then teammates in the demo's order. */
  players: readonly string[]
  posted: boolean
  video?: VideoFiles
}

/** Where the server is with the teammates' plays: they wait for the player's own, then take a demo's usual steps. */
export type TeamStep = { kind: 'waiting' } | Extract<DemoStatus, { kind: 'finding' | 'cutting' | 'montage' }>

/** The other four players of a demo, their plays and the team montage. */
export interface MatchTeam {
  matchId: string
  mates: readonly MatchMate[]
  /** Every play the team block shows: the teammates' and the player's own in the montage. */
  plays: Readonly<Record<string, TeamPlay>>
  /** Made when two or more players have plays. */
  montage?: DemoTeamMontage
  /** Left out once everything is there. */
  step?: TeamStep
}

// ---------------------------------------------------------------------------- their link

/** The page a teammate opens from their link: their plays from someone's demo. */
export interface Claim {
  code: string
  /** Who the plays are for. */
  name: string
  /** Who uploaded the demo. Left out when the player's own copy of it came first. */
  from?: string
  match: MatchFacts
  /** Best first. None when they are with their player and someone else asks. */
  plays: readonly TeamPlay[]
  /** Their own montage of the demo, once it is cut. */
  montage?: { id: string; durationSec: number; picture: Picture; posted: boolean; video?: VideoFiles }
  /** Waiting for their player to sign in; the one asking is that player; or they went to that player already. */
  state: 'open' | 'yours' | 'taken'
}

// ---------------------------------------------------------------------------- rules

/** "mihu", "mihu and kapa", "mihu, kapa and d4n". */
export function names(list: readonly string[]): string {
  if (list.length <= 1) return list.join('')
  return `${list.slice(0, -1).join(', ')} and ${list[list.length - 1]}`
}

/** Who a team montage waits for before it can be posted: teammates with plays in it who have not taken them yet. */
export function playersWaiting(mates: readonly MatchMate[]): string[] {
  return mates.filter((mate) => !mate.onPlatform && mate.plays.length > 0).map((mate) => mate.name)
}

/** "Post it once mihu and kapa have theirs" */
export function waitForPlays(waiting: readonly string[]): string {
  if (waiting.length === 0) return ''
  return `Post it once ${names(waiting)} ${waiting.length === 1 ? 'has' : 'have'} theirs`
}

/** A montage of one player's plays plays them whole. */
export function soloMontageLength(plays: readonly Pick<Play, 'durationSec'>[]): number {
  return plays.reduce((total, play) => total + play.durationSec, 0)
}

/** The team montage of one demo is cut a little tighter than the plays. */
export function demoMontageLength(plays: readonly Pick<Play, 'durationSec'>[]): number {
  return Math.round(soloMontageLength(plays) * 0.9)
}

/** The best of someone's plays first: most kills, then the newer match, then the earlier round. */
export function bestFirst<P extends Pick<Play, 'kills' | 'round' | 'matchId'>>(
  plays: readonly P[],
  playedOn: (matchId: string) => string,
): P[] {
  return [...plays].sort(
    (a, b) => b.kills - a.kills || playedOn(b.matchId).localeCompare(playedOn(a.matchId)) || a.round - b.round,
  )
}
