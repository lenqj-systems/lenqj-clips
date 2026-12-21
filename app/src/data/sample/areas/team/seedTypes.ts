import type { Picture } from '../../../../domain/types'

/** A teammate's play as the seed writes it; its match fills in the rest. */
export interface SeedMatePlay {
  id: string
  tag: string
  title: string
  round: number
  weapon: string
  secs: number
  picture: Picture
  kills: number
  kinds: readonly string[]
}

export interface SeedMate {
  name: string
  plays: readonly SeedMatePlay[]
}

/** The other four players of a demo, and which of the player's own plays go into its team montage. */
export interface SeedDemoTeam {
  /** The player's plays in the team montage. */
  mine: readonly string[]
  /** The team montage's frame. */
  cover: Picture
  mates: readonly SeedMate[]
}

/**
 * One match of the team.
 *
 * `rounds` is four characters a round: W or L; C or T for the side; the buy (p pistol, e eco,
 * f force, b full); 1 when the team got the round's first kill.
 */
export interface SeedTeamMatch {
  id: string
  opponent?: { name: string; tag: string }
  rounds: string
  /** kills, deaths, assists, ADR, KAST, headshot %, rating, opening duels won and lost, clutches won, clutches, flash assists */
  lines: Readonly<Record<string, readonly number[]>>
  /** name, kills, deaths, assists, ADR, headshot %, KAST, rating */
  them: readonly (readonly [string, number, number, number, number, number, number, number])[]
  /** who, play id, round */
  plays: readonly (readonly [string, string, number])[]
}

export interface SeedTeamMontage {
  id: string
  title: string
  matchIds: readonly string[]
  /** who, play id */
  plays: readonly (readonly [string, string])[]
  /** ISO date it was made; null: today. */
  madeOn: string | null
}
