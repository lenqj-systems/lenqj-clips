import type { GameId, MapId, Match, Picture, Play, Score, SourceId } from './types'

/**
 * Teams and teammates. A demo holds all ten players, so the server cuts the plays of the player's
 * four teammates too; they stay private until each teammate signs in with the account in the demo.
 * A team is five players (or more) whose matches together make montages and stats. A match is the
 * team's when three or more of its players are in it.
 */

/** A play by anyone in a team: the player's own or a teammate's. `by` is the name of who made it. */
export interface TeamPlay extends Play {
  by: string
}

/** A match as a page outside the player's library needs it: a claim or an invite. */
export type MatchFacts = Pick<Match, 'id' | 'gameId' | 'mapId' | 'sourceId' | 'playedOn' | 'score'>

// ---------------------------------------------------------------------------- one demo's team

/** One of the four other players of a demo. */
export interface MatchMate {
  name: string
  avatar?: Picture
  /** Has an account: their plays are theirs and they can post them. */
  onPlatform: boolean
  /** Their plays in this demo, in round order. */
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
}

/** The other four players of a demo, their plays and the team montage. */
export interface MatchTeam {
  matchId: string
  mates: readonly MatchMate[]
  /** Every play the team block shows: the teammates' and the player's own in the montage. */
  plays: Readonly<Record<string, TeamPlay>>
  /** Made when two or more players have plays. */
  montage?: DemoTeamMontage
}

// ---------------------------------------------------------------------------- a team

export type MemberStatus = 'joined' | 'invited'

export interface TeamMember {
  name: string
  avatar?: Picture
  /** The signed-in player. */
  you: boolean
  status: MemberStatus
  /** The code of an invited player's own link. */
  inviteCode?: string
}

export type Side = 'CT' | 'T'
export type Buy = 'pistol' | 'eco' | 'force' | 'full'

/** One round of a team match, from the team's side. */
export interface RoundFact {
  won: boolean
  side: Side
  buy: Buy
  /** The team got the round's first kill. */
  firstKill: boolean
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

/** A team player's line, with what the team stats add up. */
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
  /** The team's lines, by player name. */
  lines: Readonly<Record<string, TeamLine>>
  /** The other team's lines. */
  them: readonly ScoreLine[]
  /** Every play of the team in the match, in round order. */
  plays: readonly TeamPlayRef[]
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
  /** ISO time it was made, or asked for while it is still being cut. */
  madeAt: string
  status: 'cutting' | 'ready'
  /** 0 to 1: how far the cut has got. 1 once it is ready. */
  progress: number
  posted: boolean
  /** ISO time it was posted. */
  postedAt?: string
}

export interface Team {
  id: string
  name: string
  /** Up to four letters: the team's mark. */
  tag: string
  members: readonly TeamMember[]
  /** The code of the team's own link, for anyone. */
  inviteCode: string
  /** The team's matches in the last 30 days, newest first. */
  matches: readonly TeamMatch[]
  /** Every play of those matches, the player's own included. */
  plays: Readonly<Record<string, TeamPlay>>
  /** Newest first. */
  montages: readonly TeamMontage[]
}

// ---------------------------------------------------------------------------- links

/** The page a teammate opens from their link: their plays from someone's demo. */
export interface Claim {
  code: string
  /** Who the plays are for. */
  name: string
  /** Who uploaded the demo. */
  from: string
  match: MatchFacts
  /** Best first. */
  plays: readonly TeamPlay[]
  /** Their own montage of the demo. */
  montage: { id: string; durationSec: number; picture: Picture; posted: boolean }
  /** They signed in: the plays are theirs. */
  claimed: boolean
}

/** The page a player opens from a team's invite. */
export interface Invite {
  code: string
  team: { name: string; tag: string }
  /** Who it was made for; none on the team's own link. */
  name?: string
  /** Players already in. */
  members: readonly { name: string; avatar?: Picture }[]
  /** The team's last 30 days. */
  record: { won: number; lost: number }
  /** Their best plays from the team's matches, best first: at most three. */
  plays: readonly TeamPlay[]
  /** How many plays they have from the team's matches. */
  playCount: number
  matches: Readonly<Record<string, MatchFacts>>
  accepted: boolean
}

// ---------------------------------------------------------------------------- making a team

/** Someone the player could put in a team: a player of their matches. */
export interface TeamCandidate {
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
  /** Plays by name; everyone in the match has an entry. */
  plays: Readonly<Record<string, number>>
}

export interface TeamCandidates {
  /** The player's own name. */
  you: string
  candidates: readonly TeamCandidate[]
  matches: readonly CandidateMatch[]
}

export interface TeamDraft {
  name: string
  tag: string
  players: readonly string[]
}

export interface MadeTeam {
  team: Team
  /** One a player: sent to those on the platform, a link for the others. */
  invites: readonly { name: string; sent: boolean; code?: string }[]
}

// ---------------------------------------------------------------------------- rules

/** A match counts for a team when this many of its players are in it. */
export const TEAM_MATCH_PLAYERS = 3
/** At least two others besides the player. */
export const TEAM_MIN_OTHERS = 2
export const TAG_MAX = 4
export const TEAM_NAME_MAX = 24

/** "mihu", "mihu and kapa", "mihu, kapa and d4n". */
export function names(list: readonly string[]): string {
  if (list.length <= 1) return list.join('')
  return `${list.slice(0, -1).join(', ')} and ${list[list.length - 1]}`
}

/** "Post it once mihu and kapa have theirs.": teammates who still have to take their plays. */
export function waitForPlays(waiting: readonly string[]): string {
  if (waiting.length === 0) return ''
  return `Post it once ${names(waiting)} ${waiting.length === 1 ? 'has' : 'have'} theirs.`
}

/** "Post it once d4n joins.": players invited and not in yet. */
export function waitForJoin(waiting: readonly string[]): string {
  if (waiting.length === 0) return ''
  return `Post it once ${names(waiting)} ${waiting.length === 1 ? 'joins' : 'join'}.`
}

/** The team's mark from its name: "Late Round" → "LTR", "Copper" → "CPR". */
export function autoTag(name: string): string {
  const words = name.trim().toUpperCase().split(/\s+/).filter(Boolean)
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
  return value
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, TAG_MAX)
}

/** A montage of one player's plays plays them whole. */
export function soloMontageLength(plays: readonly Pick<Play, 'durationSec'>[]): number {
  return plays.reduce((total, play) => total + play.durationSec, 0)
}

/** The team montage of one demo is cut a little tighter than the plays. */
export function demoMontageLength(plays: readonly Pick<Play, 'durationSec'>[]): number {
  return Math.round(soloMontageLength(plays) * 0.9)
}

/** A team's montage is cut tighter and opens with the team's card. */
export function teamMontageLength(plays: readonly Pick<Play, 'durationSec'>[]): number {
  return demoMontageLength(plays) + 4
}

/** The frame a team montage opens on: the play with the most kills, the player's own first. */
export function coverPlay<P extends Pick<TeamPlay, 'kills' | 'by'>>(plays: readonly P[], you: string): P | undefined {
  return plays.reduce<P | undefined>((best, play) => {
    if (!best) return play
    if (play.kills !== best.kills) return play.kills > best.kills ? play : best
    return best.by !== you && play.by === you ? play : best
  }, undefined)
}

/** Where each play starts in a montage, as a share of its length: the marks on its line. */
export function montageTicks(count: number): number[] {
  return Array.from({ length: count }, (_, index) => (index + 0.5) / count)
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

/**
 * The best plays of some matches for a team montage: most kills first (a best play counts half a
 * kill more), at most `perPlayer` from each player, then in the order they happened.
 */
export function pickMontagePlays(
  team: Pick<Team, 'matches' | 'plays'>,
  matchIds: readonly string[],
  size: number,
  perPlayer = 3,
): TeamPlayRef[] {
  const byId = new Map(team.matches.map((match) => [match.matchId, match]))
  const rows = matchIds.flatMap((id) => byId.get(id)?.plays ?? [])
  const weight = (ref: TeamPlayRef) => {
    const play = team.plays[ref.playId]
    return play ? play.kills + (play.best ? 0.5 : 0) : 0
  }
  const taken = new Map<string, number>()
  const picked: TeamPlayRef[] = []
  for (const ref of [...rows].sort((a, b) => weight(b) - weight(a))) {
    if (picked.length === size) break
    const already = taken.get(ref.by) ?? 0
    if (already >= perPlayer) continue
    taken.set(ref.by, already + 1)
    picked.push(ref)
  }
  // Oldest match first, then by round.
  const order = new Map([...team.matches].reverse().map((match, index) => [match.matchId, index]))
  const matchOf = (ref: TeamPlayRef) => team.plays[ref.playId]?.matchId ?? ''
  return picked.sort((a, b) => (order.get(matchOf(a)) ?? 0) - (order.get(matchOf(b)) ?? 0) || a.round - b.round)
}

// ---------------------------------------------------------------------------- numbers

function pct(part: number, whole: number): number {
  return whole ? Math.round((part / whole) * 100) : 0
}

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

export interface MapRecord {
  mapId: string
  gameId: string
  won: number
  lost: number
  /** Matches won, 0–100. */
  pct: number
  /** Rounds won on each side, 0–100. */
  ct: number
  t: number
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
  won: number
  lost: number
  tiles: StatTile[]
  maps: MapRecord[]
  groups: { label: string; rows: Rate[] }[]
  /** Best rating first. */
  players: PlayerSummary[]
}

function sideRounds(match: TeamMatch, side: Side) {
  const rounds = match.rounds.filter((round) => round.side === side)
  return { won: rounds.filter((round) => round.won).length, of: rounds.length }
}

/** What a set of team matches adds up to, for the players named (the team's order). */
export function summarize(matches: readonly TeamMatch[], players: readonly string[]): TeamSummary {
  const rounds = sum(matches.map((match) => match.rounds.length))
  const won = matches.filter((match) => match.score.us > match.score.them).length
  const roundsWon = sum(matches.map((match) => match.score.us))
  const pistols = sum(matches.map((match) => [0, 12].filter((index) => match.rounds[index]?.won).length))
  const opening = sum(matches.map((match) => match.rounds.filter((round) => round.firstKill).length))
  const lines = matches.flatMap((match) => Object.values(match.lines))
  const clutchesWon = sum(lines.map((line) => line.clutchesWon))
  const clutches = sum(lines.map((line) => line.clutches))

  const tiles: StatTile[] = [
    { label: 'Win rate', value: `${pct(won, matches.length)}%`, sub: `${won}–${matches.length - won}` },
    { label: 'Rounds won', value: `${pct(roundsWon, rounds)}%`, sub: `${roundsWon} of ${rounds}` },
    { label: 'Pistol rounds', value: `${pct(pistols, 2 * matches.length)}%`, sub: `${pistols} of ${2 * matches.length}` },
    { label: 'Opening duels', value: `${pct(opening, rounds)}%`, sub: `${opening}–${rounds - opening}` },
    { label: 'Clutches', value: `${pct(clutchesWon, clutches)}%`, sub: `${clutchesWon} of ${clutches}` },
  ]

  const byMap = new Map<string, { gameId: string; n: number; w: number; ctw: number; ctn: number; tw: number; tn: number }>()
  for (const match of matches) {
    const entry = byMap.get(match.mapId) ?? { gameId: match.gameId, n: 0, w: 0, ctw: 0, ctn: 0, tw: 0, tn: 0 }
    const ct = sideRounds(match, 'CT')
    const t = sideRounds(match, 'T')
    entry.n += 1
    entry.w += match.score.us > match.score.them ? 1 : 0
    entry.ctw += ct.won
    entry.ctn += ct.of
    entry.tw += t.won
    entry.tn += t.of
    byMap.set(match.mapId, entry)
  }
  const maps = [...byMap.entries()]
    .sort(([a, x], [b, y]) => y.n - x.n || a.localeCompare(b))
    .map(([mapId, e]) => ({ mapId, gameId: e.gameId, won: e.w, lost: e.n - e.w, pct: pct(e.w, e.n), ct: pct(e.ctw, e.ctn), t: pct(e.tw, e.tn) }))

  const count = (test: (round: RoundFact) => boolean) => sum(matches.map((match) => match.rounds.filter(test).length))
  const buys: [Buy, string][] = [
    ['pistol', 'Pistol rounds'],
    ['eco', 'Eco'],
    ['force', 'Force buy'],
    ['full', 'Full buy'],
  ]
  const groups = [
    {
      label: 'By side',
      rows: [
        rate('CT side', count((r) => r.side === 'CT' && r.won), count((r) => r.side === 'CT')),
        rate('T side', count((r) => r.side === 'T' && r.won), count((r) => r.side === 'T')),
      ],
    },
    {
      label: 'After the first kill',
      rows: [
        rate('Our first kill', count((r) => r.firstKill && r.won), count((r) => r.firstKill)),
        rate('Their first kill', count((r) => !r.firstKill && r.won), count((r) => !r.firstKill)),
      ],
    },
    { label: 'By buy', rows: buys.map(([buy, label]) => rate(label, count((r) => r.buy === buy && r.won), count((r) => r.buy === buy))) },
  ]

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

  return { matches: matches.length, won, lost: matches.length - won, tiles, maps, groups, players: summaries }
}

/** "1.11": ratings and K–D ratios read with two decimals. */
export function decimal(value: number): string {
  return value.toFixed(2)
}

export interface Half {
  label: string
  side: Side
  won: number
  lost: number
  /** Index of its first round in the match. */
  start: number
  rounds: readonly RoundFact[]
}

/** The rounds of a match by half: twelve a half, then overtime. */
export function halvesOf(match: Pick<TeamMatch, 'rounds'>): Half[] {
  const parts: [number, number, string][] = [
    [0, 12, 'First half'],
    [12, 24, 'Second half'],
    [24, match.rounds.length, 'Overtime'],
  ]
  return parts.flatMap(([start, end, label]) => {
    if (start >= match.rounds.length) return []
    const rounds = match.rounds.slice(start, Math.min(end, match.rounds.length))
    const won = rounds.filter((round) => round.won).length
    const side = rounds[0]?.side ?? 'CT'
    return [{ label, side, won, lost: rounds.length - won, start, rounds }]
  })
}

/** The five numbers at the top of a team match. */
export function matchTiles(match: TeamMatch): { label: string; value: string }[] {
  const lines = Object.values(match.lines)
  const firstKills = match.rounds.filter((round) => round.firstKill).length
  const ct = sideRounds(match, 'CT')
  const t = sideRounds(match, 'T')
  const pistols = [0, 12].filter((index) => match.rounds[index]?.won).length
  return [
    { label: 'Pistol rounds', value: `${pistols} of 2` },
    { label: 'Opening duels', value: `${firstKills}–${match.rounds.length - firstKills}` },
    { label: 'CT side', value: `${ct.won}–${ct.of - ct.won}` },
    { label: 'T side', value: `${t.won}–${t.of - t.won}` },
    { label: 'Clutches', value: `${sum(lines.map((line) => line.clutchesWon))} of ${sum(lines.map((line) => line.clutches))}` },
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

/** Whether a match was won. */
export function isWin(score: Score): boolean {
  return score.us > score.them
}

/**
 * What a team being made would have had in the last 30 days: the matches where at least three of
 * the chosen players played, how many of those were won, and the chosen players' plays in them.
 */
export function draftRecord(
  matches: readonly CandidateMatch[],
  players: readonly string[],
): { matches: number; won: number; plays: number } {
  const together = matches.filter((match) => players.filter((name) => name in match.plays).length >= TEAM_MATCH_PLAYERS)
  return {
    matches: together.length,
    won: together.filter((match) => match.won).length,
    plays: together.reduce((total, match) => total + players.reduce((sum, name) => sum + (match.plays[name] ?? 0), 0), 0),
  }
}
