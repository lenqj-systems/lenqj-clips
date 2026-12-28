import { TEAM_DAYS, TEAM_MATCH_PLAYERS } from '../contract.ts'
import { before, DAY, type Clock } from '../lib/clock.ts'
import { aliasOf } from '../lib/ids.ts'
import { distinct } from '../lib/text.ts'
import { detailOf, type BoardLine, type MatchDetail, type Matches, type MatchRow } from '../matches/matches.ts'
import type { Member, Roster } from './rosters.ts'

/** A match that enough of a team played on one side. */
export interface Game {
  /** The same for the whole team: in the players' own libraries the match has an id for each of them. */
  id: string
  /** The match as one of them has it, seen from the team's side. */
  match: MatchRow
  detail: MatchDetail
  /** Who of the team was in it, in the team's order. */
  players: readonly Member[]
  /** Everyone on that side, the team first. Each name is there once, and the team's players have the one its pages use. */
  lines: readonly (BoardLine & { name: string })[]
}

/**
 * Which matches are a team's: the ones where three or more of its players were on the same side. Who was asked in counts
 * like who is in, so a new team starts with the matches it has played already.
 */
export class Games {
  readonly #clock: Clock
  readonly #matches: Matches

  constructor(options: { clock: Clock; matches: Matches }) {
    this.#clock = options.clock
    this.#matches = options.matches
  }

  /** The team's last 30 days, the newest match first, each as the one who asks has it if they were in it. */
  of(roster: Roster, viewerId?: string): Game[] {
    const since = before(this.#clock, TEAM_DAYS * DAY)
    const copies = new Map<string, MatchRow[]>()
    for (const member of roster.members) {
      if (member.since === null) continue
      for (const match of this.#matches.of(member.player.id)) {
        if (match.played_on >= since) copies.set(match.checksum, [...(copies.get(match.checksum) ?? []), match])
      }
    }
    return [...copies.values()]
      .flatMap((matches) => {
        const seen = matches.map((match) => this.#game(roster, match))
        // The team can be on both sides, in a game among themselves: the side with more of them is theirs.
        const [first] = seen.sort((a, b) => b.players.length - a.players.length || Number(b.match.player_id === viewerId) - Number(a.match.player_id === viewerId))
        return first && isTheirs(first) ? [first] : []
      })
      .sort((a, b) => b.match.played_on.localeCompare(a.match.played_on))
  }

  /** Whether a match in the library of one of them is the team's, however long ago it was played. */
  has(roster: Roster, match: MatchRow): boolean {
    return isTheirs(this.#game(roster, match))
  }

  #game({ members }: Roster, match: MatchRow): Game {
    const detail = detailOf(match)
    const lineOf = ({ player }: Member) => detail.team.find((line) => line.steamId === player.steam_id)
    const players = members.filter((member) => lineOf(member) !== undefined)
    const theirs = players.map(lineOf)
    const others = detail.team.filter((line) => !theirs.includes(line))
    const names = distinct(others.map((line) => line.name), members.map((member) => member.name))
    return {
      id: gameId(match),
      match,
      detail,
      players,
      lines: [
        ...players.flatMap((member) => ({ ...(lineOf(member) as BoardLine), name: member.name })),
        ...others.map((line, index) => ({ ...line, name: names[index] ?? line.name })),
      ],
    }
  }
}

/** What the team's pages call a match. */
export function gameId(match: Pick<MatchRow, 'checksum'>): string {
  return aliasOf(match.checksum)
}

function isTheirs({ players }: Game): boolean {
  return players.length >= TEAM_MATCH_PLAYERS
}
