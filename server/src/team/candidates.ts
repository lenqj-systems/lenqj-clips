import { autoTag, cleanTag, TEAM_DAYS, type MadeTeam, type TeamCandidates, type TeamDraft } from '../contract.ts'
import { before, DAY, type Clock } from '../lib/clock.ts'
import { aliasOf } from '../lib/ids.ts'
import { Refusal } from '../lib/refusal.ts'
import { distinct } from '../lib/text.ts'
import { detailOf, type Matches } from '../matches/matches.ts'
import { cleanName, faceOf, hasJoined, NAMELESS, type PlayerRow, type Players } from '../players/players.ts'
import type { Videos } from '../videos/videos.ts'
import type { Rosters } from './rosters.ts'
import { isPerson, type Teammates } from './teammates.ts'

/** How many people a player can choose from. */
const OFFERED = 12

/** Someone who was on the player's side. */
interface Met {
  id: string
  steamId: string
  /** What the page calls them; no two people go by the same name on it. */
  name: string
  /** The name they had in the newest of the matches. */
  playedAs: string
  /** Their account here, if they have one. */
  account: PlayerRow | undefined
  together: number
}

/** Making a team, out of the people a player was in matches with. */
export class Candidates {
  readonly #clock: Clock
  readonly #players: Players
  readonly #matches: Matches
  readonly #videos: Videos
  readonly #rosters: Rosters
  readonly #teammates: Teammates

  constructor(options: { clock: Clock; players: Players; matches: Matches; videos: Videos; rosters: Rosters; teammates: Teammates }) {
    this.#clock = options.clock
    this.#players = options.players
    this.#matches = options.matches
    this.#videos = options.videos
    this.#rosters = options.rosters
    this.#teammates = options.teammates
  }

  of(player: PlayerRow): TeamCandidates {
    const met = this.#met(player)
    const you = { id: candidateId(player, player.steam_id), name: player.name, ...faceOf(player) }
    const since = before(this.#clock, TEAM_DAYS * DAY)
    const recent = this.#matches.of(player.id).filter((match) => match.played_on >= since)
    return {
      you,
      candidates: met.map(({ id, name, account, together }) => ({ id, name, ...(account ? faceOf(account) : {}), onPlatform: account !== undefined, together })),
      matches: recent.map((match) => {
        const here = new Set(detailOf(match).team.map((line) => line.steamId))
        const theirs = met.filter(({ steamId }) => here.has(steamId)).map(({ id, steamId }) => [id, this.#teammates.playsOf(steamId, match.checksum) ?? 0] as const)
        return { matchId: match.id, won: match.us > match.them, plays: Object.fromEntries([[you.id, this.#videos.playsIn(match.id)], ...theirs]) }
      }),
    }
  }

  make(player: PlayerRow, { name, tag: typed, players }: TeamDraft): MadeTeam {
    const chosen = this.#met(player).filter(({ id }) => players.includes(id))
    if (chosen.length < players.length) throw new Refusal(400, 'invalid', { problems: 'every player of a team was in a match with whoever makes it' })
    const tag = cleanTag(typed) || autoTag(name)
    if (!tag) throw new Refusal(400, 'invalid', { problems: 'a team’s tag has one to four letters or digits' })
    const others = chosen.map(({ steamId, playedAs }) => ({ steamId, name: playedAs }))
    const { members } = this.#rosters.make(player, { name, tag }, others)
    return {
      team: { name, tag },
      invites: members
        .filter((member) => member.since === null)
        .map((member) => {
          // Whoever is here finds the invite on their own Team page; the others need the link.
          const sent = hasJoined(member.player)
          return { name: member.name, ...faceOf(member.player), sent, ...(!sent && member.code ? { code: member.code } : {}) }
        }),
    }
  }

  /** The people on the player's side in all their matches: those they were with most first, then the ones they met last. */
  #met(player: PlayerRow): Met[] {
    const people = new Map<string, { playedAs: string; together: number }>()
    for (const match of this.#matches.of(player.id)) {
      for (const { steamId = '', name } of detailOf(match).team) {
        if (steamId === player.steam_id || !isPerson(steamId)) continue
        const known = people.get(steamId)
        people.set(steamId, { playedAs: known?.playedAs ?? (cleanName(name) || NAMELESS), together: (known?.together ?? 0) + 1 })
      }
    }
    const met = [...people]
      .sort(([, a], [, b]) => b.together - a.together)
      .slice(0, OFFERED)
      .map(([steamId, { playedAs, together }]) => {
        const account = this.#players.bySteamId(steamId)
        return { id: candidateId(player, steamId), steamId, playedAs, account: hasJoined(account) ? account : undefined, together }
      })
    const names = distinct(met.map(({ account, playedAs }) => account?.name ?? playedAs), [player.name])
    return met.map((one, index) => ({ ...one, name: names[index] ?? one.playedAs }))
  }
}

/** What a player's page calls someone they met: their Steam ID stays here. */
function candidateId(player: PlayerRow, steamId: string): string {
  return aliasOf(player.id, steamId)
}
