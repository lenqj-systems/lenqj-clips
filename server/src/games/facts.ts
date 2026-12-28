import { z } from 'zod'

/**
 * What the highlights engine says about a match, in its own words (map names as the game writes them,
 * weapons as the demo parser names them). The game's rules turn them into the site's words.
 */

const count = z.number().int().min(0).max(1_000_000)
const name = z.string().max(200)

const kill = z.object({
  weapon: name,
  weaponType: name.default(''),
  headshot: z.boolean().default(false),
  wallbang: z.boolean().default(false),
  noScope: z.boolean().default(false),
  throughSmoke: z.boolean().default(false),
})

const play = z.object({
  /** The engine's name for it: "r12_3k", "r07_ace_clutch1v3". Its files come under this name. */
  key: z.string().regex(/^[a-z0-9_]{1,60}$/),
  round: count,
  labels: z.array(z.string().max(20)).max(8),
  durationSec: z.number().min(0).max(600),
  kills: z.array(kill).max(50),
})

const scoreboardRow = z.object({
  steamId: z.string().max(20),
  name,
  kills: count,
  deaths: count,
  assists: count,
  headshotKills: count,
  adr: z.number().min(0).max(1000),
  kast: z.number().min(0).max(100),
  rating: z.number().min(-10).max(20),
  // For the numbers of a whole team. An engine from before teams leaves them out.
  openingWon: count.optional(),
  openingLost: count.optional(),
  clutchesWon: count.optional(),
  clutches: count.optional(),
  flashAssists: count.optional(),
})

const round = z.object({
  /** Whether the player's side won it, and the player's kills in it. */
  won: z.boolean(),
  kills: count,
  /** The side they were on, what that side bought, and whether the first kill was theirs; what the demo does not say is left out. */
  side: z.enum(['CT', 'T']).optional(),
  buy: name.optional(),
  firstKill: z.boolean().optional(),
})

export const matchFacts = z.object({
  gameId: z.string().max(20),
  checksum: z.string().min(1).max(100),
  map: name,
  source: name,
  mode: name.default(''),
  playedOn: z.iso.datetime({ offset: true }),
  score: z.object({ us: count, them: count }),
  /** Every round, in order. */
  rounds: z.array(round).max(200),
  /** The player's side, the player included; and the other one, with the name the server had for it. */
  team: z.array(scoreboardRow).min(1).max(20),
  opponents: z.array(scoreboardRow).max(20),
  opponent: name.optional(),
  /** The player's kills by weapon. */
  weapons: z.array(z.object({ weapon: name, kills: count })).max(60),
  plays: z.array(play).max(60),
})

/** The scoreboard's order: most kills first, then fewest deaths. */
export function byScore(a: ScoreboardFacts, b: ScoreboardFacts): number {
  return b.kills - a.kills || a.deaths - b.deaths
}

export type MatchFacts = z.infer<typeof matchFacts>
export type ScoreboardFacts = z.infer<typeof scoreboardRow>
export type PlayFacts = z.infer<typeof play>
export type KillFacts = z.infer<typeof kill>
