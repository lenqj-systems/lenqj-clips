// The server goes by the same rules, so this file names the ones it needs in full (server/src/contract.ts).
import { recordOf, recordText, type MatchRecord } from './outcome.ts'
import { byHalf, type Half } from './rounds.ts'
import { MONTAGE_PLAYS, montageLength, type MontageStatus } from './studio.ts'
import type { MatchFacts, TeamPlay } from './teammates.ts'
import type { GameId, MapId, Picture, Play, Score, SourceId } from './types'

/**
 * Teams: five players (or more) whose matches together make montages and stats. A match is the
 * team's when three or more of its players are in it. What one demo brings its teammates is in teammates.ts.
 */

// ---------------------------------------------------------------------------- a team

export type MemberStatus = 'joined' | 'invited'

export interface TeamMember {
  /** Their place in the team, for taking them out of it. */
  id: string
  /** Each name is in the team once: a second mihu is "mihu (2)". */
  name: string
  avatar?: Picture
  /** The signed-in player. */
  you: boolean
  status: MemberStatus
  /** The address of their page, for someone who has one. */
  handle?: string
  /** The code of an invited player's own link. */
  inviteCode?: string
}

export type Side = 'CT' | 'T'
export type Buy = 'pistol' | 'eco' | 'force' | 'full'

/** One round of a team match, from the team's side. What the demo does not say is left out. */
export interface RoundFact {
  won: boolean
  side?: Side
  buy?: Buy
  /** Whether the round's first kill was the team's. Left out of a round without one. */
  firstKill?: boolean
}

/** A player's line on a scoreboard. */
export interface ScoreLine {
  name: string
  kills: number
  deaths: number
  assists: number
  adr: number
  /** Share of kills that were headshots, 0–100. */
  headshots: number
  /** Share of rounds with a kill, assist, survival or trade, 0–100. */
  kast: number
  rating: number
}

/** A line on the team's side, with what the team stats add up. */
export interface TeamLine extends ScoreLine {
  openingWon: number
  openingLost: number
  clutchesWon: number
  clutches: number
  flashAssists: number
}

/** Who made a play in a team match, and in which round. */
export interface TeamPlayRef {
  by: string
  playId: string
  round: number
}

/** One match of a team, round by round. */
export interface TeamMatch {
  matchId: string
  gameId: GameId
  mapId: MapId
  sourceId: SourceId
  playedOn: string
  score: Score
  picture: Picture
  /** The other team, when it is a team of its own: a scrim. */
  opponent?: { name: string; tag: string }
  rounds: readonly RoundFact[]
  /** The lines on the team's side, by player name; whoever played with them that day has one too. */
  lines: Readonly<Record<string, TeamLine>>
  /** The other team's lines. */
  them: readonly ScoreLine[]
  /** The team's plays in the match, in round order: everyone's who is in, and those the player may watch of who is not. */
  plays: readonly TeamPlayRef[]
  /** More plays of it are on their way, and its montage after them. */
  coming?: boolean
}

/** Someone with a play in a team montage and no account yet. */
export interface AwaitedPlayer {
  name: string
  /** The code of the link that gives them their plays from that match. */
  claimCode?: string
}

/** A montage cut from the team's plays: a week of matches, or one match. */
export interface TeamMontage {
  id: string
  title: string
  /** The matches it is cut from; one when it is a match's montage. */
  matchIds: readonly string[]
  /** In the order they play. */
  playIds: readonly string[]
  /** Who has a play in it, in the team's order. */
  players: readonly string[]
  durationSec: number
  picture: Picture
  /** ISO time it was made, or asked for while it is still being made. */
  madeAt: string
  status: MontageStatus
  /** ISO time it was posted. */
  postedAt?: string
  /** The player whose video it is. Posting it is up to them. */
  by: string
  /** It can be posted once each of them has an account. */
  waitsFor: readonly AwaitedPlayer[]
}

export interface Team {
  id: string
  name: string
  /** Up to four letters: the team's mark. */
  tag: string
  members: readonly TeamMember[]
  /** The code of the team's own link, for anyone. */
  inviteCode: string
  /** The signed-in player looks after the team: they can take someone out, or an invite back. */
  lead: boolean
  /** The team's matches in the last 30 days, newest first. */
  matches: readonly TeamMatch[]
  /** Every play of those matches the player can watch, their own included. */
  plays: Readonly<Record<string, TeamPlay>>
  /** Newest first. */
  montages: readonly TeamMontage[]
}

/** What the team calls the signed-in player: their own name, or "mihu (2)" beside another mihu. */
export function yourName({ members }: Pick<Team, 'members'>): string {
  return members.find((member) => member.you)?.name ?? ''
}

/** Everyone who is in, without those who were only asked. */
export function joinedNames({ members }: { members: readonly Pick<TeamMember, 'name' | 'status'>[] }): string[] {
  return members.filter((member) => member.status === 'joined').map((member) => member.name)
}

// ---------------------------------------------------------------------------- links

/** The page a player opens from a team's invite. */
export interface Invite {
  code: string
  team: { name: string; tag: string }
  /** Who it was made for; none on the team's own link. */
  name?: string
  /** Players already in. */
  members: readonly { name: string; avatar?: Picture }[]
  /** The team's last 30 days. */
  record: MatchRecord
  /** Their best plays from the team's matches, best first: at most three. */
  plays: readonly TeamPlay[]
  /** How many plays they have from the team's matches. */
  playCount: number
  matches: Readonly<Record<string, MatchFacts>>
  /** The signed-in player is in the team. */
  accepted: boolean
  /** Why the signed-in player cannot join: it is someone else's invite, they are in another team, or there is no room. */
  blocked?: 'not-yours' | 'in-a-team' | 'team-full'
}

/** An invite made for the signed-in player, which waits for their answer. */
export type WaitingInvite = Pick<Invite, 'code' | 'team' | 'members' | 'record'>

// ---------------------------------------------------------------------------- making a team

/** Someone the player could put in a team: a player of their matches. */
export interface TeamCandidate {
  id: string
  name: string
  avatar?: Picture
  onPlatform: boolean
  /** Matches with the player. */
  together: number
}

/** The player's last 30 days, for the preview: who played each match and their plays. */
export interface CandidateMatch {
  matchId: string
  won: boolean
  /** Plays by the candidate's id; everyone in the match has an entry, the player too. */
  plays: Readonly<Record<string, number>>
}

export interface TeamCandidates {
  /** The player, who is in the team they make. */
  you: Pick<TeamCandidate, 'id' | 'name' | 'avatar'>
  /** Those they were with most come first. */
  candidates: readonly TeamCandidate[]
  matches: readonly CandidateMatch[]
}

export interface TeamDraft {
  name: string
  tag: string
  /** The ids of the candidates to invite. */
  players: readonly string[]
}

export interface MadeTeam {
  team: Pick<Team, 'name' | 'tag'>
  /** One a player: sent to those on the platform, a link for the others. */
  invites: readonly { name: string; avatar?: Picture; sent: boolean; code?: string }[]
}

// ---------------------------------------------------------------------------- rules

/** A match counts for a team when this many of its players are in it. */
export const TEAM_MATCH_PLAYERS = 3
/** At least two others besides the player. */
export const TEAM_MIN_OTHERS = 2
/** A five with everyone who comes in for them. */
export const TEAM_MAX = 10
/** How far back a team's matches and numbers go. */
export const TEAM_DAYS = 30
export const TAG_MAX = 4
export const TEAM_NAME_MAX = 24

/** The players a team is most likely made of: the four the player was with most, and more than once. */
export function likelyPlayers(candidates: readonly TeamCandidate[]): string[] {
  return candidates
    .filter((candidate) => candidate.together > 1)
    .slice(0, 4)
    .map((candidate) => candidate.id)
}

/** Capitals without their accents: "Băieții" → "BAIETII". */
function plainCapitals(text: string): string {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toUpperCase()
}

/** The team's mark from its name: "Late Round" → "LTR", "Copper" → "CPR". Empty for a name without a letter it can take. */
export function autoTag(name: string): string {
  const words = plainCapitals(name).trim().split(/\s+/).filter(Boolean)
  const first = words[0]
  if (!first) return ''
  let tag = words
    .map((word) => word[0] ?? '')
    .join('')
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, TAG_MAX)
  if (tag.length < 3) {
    const extra = first.slice(1).replace(/[^BCDFGHJKLMNPQRSTVWXZ0-9]/g, '')
    tag = (tag.slice(0, 1) + extra.slice(0, 3 - tag.length) + tag.slice(1)).slice(0, TAG_MAX)
  }
  return tag
}

/** What a typed tag keeps: capitals and digits, four at most. */
export function cleanTag(value: string): string {
  return plainCapitals(value)
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, TAG_MAX)
}

/** How long a montage of these plays comes out. */
export function teamMontageLength(plays: readonly Pick<Play, 'durationSec'>[]): number {
  return montageLength(plays.map((play) => play.durationSec))
}

/** The frame a team montage opens on: the play with the most kills, the player's own first. */
export function coverPlay<P extends Pick<TeamPlay, 'kills' | 'by'>>(plays: readonly P[], you: string): P | undefined {
  return plays.reduce<P | undefined>((best, play) => {
    if (!best) return play
    if (play.kills !== best.kills) return play.kills > best.kills ? play : best
    return best.by !== you && play.by === you ? play : best
  }, undefined)
}

/**
 * What a match's montage is made of: the plays of everyone who is in the team, as they happened, and the best of them
 * when there are too many. Nothing when they are all one player's: that is not a team's montage.
 */
export function montageOfMatch<P extends Pick<TeamPlay, 'by' | 'kills' | 'round'>>(plays: readonly P[], joined: readonly string[]): P[] {
  const best = plays
    .filter((play) => joined.includes(play.by))
    .sort((a, b) => b.kills - a.kills)
    .slice(0, MONTAGE_PLAYS.max)
  return new Set(best.map((play) => play.by)).size > 1 ? best.sort((a, b) => a.round - b.round) : []
}

/** The plays a match's montage would have now: none while they are still being cut. */
export function montagePlays(team: Pick<Team, 'members' | 'plays'>, match: Pick<TeamMatch, 'plays' | 'coming'>): TeamPlay[] {
  if (match.coming) return []
  return montageOfMatch(
    match.plays.flatMap((ref) => team.plays[ref.playId] ?? []),
    joinedNames(team),
  )
}

/** The newest match a montage can be made of, and the plays it would have. */
export function montageToMake(team: Pick<Team, 'members' | 'plays' | 'matches'>): { match: TeamMatch; plays: TeamPlay[] } | undefined {
  for (const match of team.matches) {
    const plays = montagePlays(team, match)
    if (plays.length > 0) return { match, plays }
  }
  return undefined
}

// ---------------------------------------------------------------------------- numbers

function pct(part: number, whole: number): number {
  return whole ? Math.round((part / whole) * 100) : 0
}

/** "54%", or a dash in a table where there was nothing to win. */
const share = (won: number, of: number) => (of ? `${pct(won, of)}%` : '—')

/** Nothing for what there was none of: a match without clutches, a demo that does not say who was on which side. */
const counted = <T>(of: number, number: T): T[] => (of > 0 ? [number] : [])

const sum = (values: readonly number[]) => values.reduce((total, value) => total + value, 0)

export interface Rate {
  label: string
  won: number
  of: number
  /** 0–100. */
  pct: number
}

function rate(label: string, won: number, of: number): Rate {
  return { label, won, of, pct: pct(won, of) }
}

export interface StatTile {
  label: string
  value: string
  sub: string
}

export interface MapRecord extends MatchRecord {
  mapId: string
  gameId: string
  /** Matches won, 0–100. */
  pct: number
  /** Rounds won on each side: "54%". */
  ct: string
  t: string
}

export interface PlayerSummary {
  name: string
  rating: number
  kd: number
  adr: number
  kast: number
  openingWon: number
  openingLost: number
  clutchesWon: number
  clutches: number
  flashAssists: number
  plays: number
}

export interface TeamSummary {
  matches: number
  record: MatchRecord
  tiles: StatTile[]
  maps: MapRecord[]
  /** Only what there were rounds of. */
  groups: { label: string; rows: Rate[] }[]
  /** Best rating first. */
  players: PlayerSummary[]
}

type Rounds = readonly RoundFact[]

/** How many of these rounds were won, out of how many. */
function wonOf(rounds: Rounds) {
  return { won: rounds.filter((round) => round.won).length, of: rounds.length }
}

const onSide = (rounds: Rounds, side: Side) => rounds.filter((round) => round.side === side)
const bought = (rounds: Rounds, buy: Buy) => rounds.filter((round) => round.buy === buy)

/** Whose first kills they were. */
function firstKills(rounds: Rounds) {
  return { ours: rounds.filter((round) => round.firstKill === true), theirs: rounds.filter((round) => round.firstKill === false) }
}

/** What a set of team matches adds up to, for the players named (the team's order). */
export function summarize(matches: readonly TeamMatch[], players: readonly string[]): TeamSummary {
  const rounds = matches.flatMap((match) => match.rounds)
  const record = recordOf(matches.map((match) => match.score))
  const roundsWon = sum(matches.map((match) => match.score.us))
  const pistols = wonOf(bought(rounds, 'pistol'))
  const { ours, theirs } = firstKills(rounds)
  const lines = matches.flatMap((match) => Object.values(match.lines))
  const clutchesWon = sum(lines.map((line) => line.clutchesWon))
  const clutches = sum(lines.map((line) => line.clutches))
  const duels = ours.length + theirs.length

  const tiles: StatTile[] = [
    { label: 'Win rate', value: share(record.won, matches.length), sub: recordText(record) },
    ...counted(rounds.length, { label: 'Rounds won', value: share(roundsWon, rounds.length), sub: `${roundsWon} of ${rounds.length}` }),
    ...counted(pistols.of, { label: 'Pistol rounds', value: share(pistols.won, pistols.of), sub: `${pistols.won} of ${pistols.of}` }),
    ...counted(duels, { label: 'Opening duels', value: share(ours.length, duels), sub: `${ours.length}–${theirs.length}` }),
    ...counted(clutches, { label: 'Clutches', value: share(clutchesWon, clutches), sub: `${clutchesWon} of ${clutches}` }),
  ]

  const byMap = new Map<string, TeamMatch[]>()
  for (const match of matches) byMap.set(match.mapId, [...(byMap.get(match.mapId) ?? []), match])
  const maps = [...byMap.entries()]
    .sort(([a, x], [b, y]) => y.length - x.length || a.localeCompare(b))
    .flatMap(([mapId, played]): MapRecord[] => {
      const [any] = played
      if (!any) return []
      const ended = recordOf(played.map((match) => match.score))
      const side = (which: Side) => wonOf(onSide(played.flatMap((match) => match.rounds), which))
      const [ct, t] = [side('CT'), side('T')]
      return [{ mapId, gameId: any.gameId, ...ended, pct: pct(ended.won, played.length), ct: share(ct.won, ct.of), t: share(t.won, t.of) }]
    })

  const buys: [Buy, string][] = [
    ['pistol', 'Pistol rounds'],
    ['eco', 'Eco'],
    ['force', 'Force buy'],
    ['full', 'Full buy'],
  ]
  const rateOf = (label: string, among: Rounds) => rate(label, wonOf(among).won, among.length)
  const groups = [
    { label: 'By side', rows: [rateOf('CT side', onSide(rounds, 'CT')), rateOf('T side', onSide(rounds, 'T'))] },
    { label: 'After the first kill', rows: [rateOf('Our first kill', ours), rateOf('Their first kill', theirs)] },
    { label: 'By buy', rows: buys.map(([buy, label]) => rateOf(label, bought(rounds, buy))) },
  ]
    .map((group) => ({ ...group, rows: group.rows.filter((row) => row.of > 0) }))
    .filter((group) => group.rows.length > 0)

  const summaries = players.flatMap((name): PlayerSummary[] => {
    const rows = matches.flatMap((match) => {
      const line = match.lines[name]
      return line ? [{ line, rounds: match.rounds.length }] : []
    })
    const weight = sum(rows.map((row) => row.rounds))
    if (!weight) return []
    const weighted = (read: (line: TeamLine) => number) => sum(rows.map((row) => read(row.line) * row.rounds)) / weight
    const deaths = sum(rows.map((row) => row.line.deaths))
    return [
      {
        name,
        rating: weighted((line) => line.rating),
        kd: deaths ? sum(rows.map((row) => row.line.kills)) / deaths : 0,
        adr: Math.round(weighted((line) => line.adr)),
        kast: Math.round(weighted((line) => line.kast)),
        openingWon: sum(rows.map((row) => row.line.openingWon)),
        openingLost: sum(rows.map((row) => row.line.openingLost)),
        clutchesWon: sum(rows.map((row) => row.line.clutchesWon)),
        clutches: sum(rows.map((row) => row.line.clutches)),
        flashAssists: sum(rows.map((row) => row.line.flashAssists)),
        plays: sum(matches.map((match) => match.plays.filter((ref) => ref.by === name).length)),
      },
    ]
  })
  summaries.sort((a, b) => b.rating - a.rating)

  return { matches: matches.length, record, tiles, maps, groups, players: summaries }
}

/** "1.11": ratings and K–D ratios read with two decimals. */
export function decimal(value: number): string {
  return value.toFixed(2)
}

/**
 * The rounds of a match by half, with the side the team was on when it was the same all through. The second pistol
 * round says how long a half was in this match; `perHalf` is what the game usually plays.
 */
export function halvesOf(match: Pick<TeamMatch, 'rounds'>, perHalf: number): (Half<RoundFact> & { side?: Side | undefined })[] {
  const second = match.rounds.findIndex((round, index) => index > 0 && round.buy === 'pistol')
  return byHalf(match.rounds, second > 0 ? second : perHalf).map((half) => {
    const sides = new Set(half.rounds.map((round) => round.side))
    return { ...half, side: sides.size === 1 ? half.rounds[0]?.side : undefined }
  })
}

/** The numbers at the top of a team match: those the demo has. */
export function matchTiles(match: TeamMatch): { label: string; value: string }[] {
  const lines = Object.values(match.lines)
  const { ours, theirs } = firstKills(match.rounds)
  const ct = wonOf(onSide(match.rounds, 'CT'))
  const t = wonOf(onSide(match.rounds, 'T'))
  const pistols = wonOf(bought(match.rounds, 'pistol'))
  const clutches = sum(lines.map((line) => line.clutches))
  return [
    ...counted(pistols.of, { label: 'Pistol rounds', value: `${pistols.won} of ${pistols.of}` }),
    ...counted(ours.length + theirs.length, { label: 'Opening duels', value: `${ours.length}–${theirs.length}` }),
    ...counted(ct.of, { label: 'CT side', value: `${ct.won}–${ct.of - ct.won}` }),
    ...counted(t.of, { label: 'T side', value: `${t.won}–${t.of - t.won}` }),
    ...counted(clutches, { label: 'Clutches', value: `${sum(lines.map((line) => line.clutchesWon))} of ${clutches}` }),
  ]
}

/** The team's best player of a match: the highest rating, the team's order breaking a tie. */
export function bestPlayer(match: TeamMatch, players: readonly string[]): { name: string; rating: number } | undefined {
  return players.reduce<{ name: string; rating: number } | undefined>((best, name) => {
    const line = match.lines[name]
    if (!line) return best
    return !best || line.rating > best.rating ? { name, rating: line.rating } : best
  }, undefined)
}

/** Who made plays in a match, in the team's order. */
export function playersWithPlays(refs: readonly Pick<TeamPlayRef, 'by'>[], players: readonly string[]): string[] {
  const made = new Set(refs.map((ref) => ref.by))
  return players.filter((name) => made.has(name))
}

/**
 * What a team being made would have had in the last 30 days: the matches where at least three of
 * the chosen players played, how many of those were won, and the chosen players' plays in them.
 */
export function draftRecord(matches: readonly CandidateMatch[], ids: readonly string[]): { matches: number; won: number; plays: number } {
  const together = matches.filter((match) => ids.filter((id) => id in match.plays).length >= TEAM_MATCH_PLAYERS)
  return {
    matches: together.length,
    won: together.filter((match) => match.won).length,
    plays: sum(together.flatMap((match) => ids.map((id) => match.plays[id] ?? 0))),
  }
}
