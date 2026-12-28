import { TEAM_MAX, type Invite } from '../contract.ts'
import type { Hub } from '../events/hub.ts'
import type { Clock } from '../lib/clock.ts'
import { aliasOf, newId } from '../lib/ids.ts'
import { notFound, Refusal } from '../lib/refusal.ts'
import { distinct } from '../lib/text.ts'
import type { PlayerRow, Players } from '../players/players.ts'
import type { Store } from '../store/database.ts'
import type { Videos } from '../videos/videos.ts'

export interface TeamRow {
  id: string
  name: string
  tag: string
  invite_code: string
  made_at: string
}

/** Someone in a team, or asked to be. */
export interface Member {
  player: PlayerRow
  /** What the team's pages call them: no two go by the same name. */
  name: string
  /** When they came in; null while they were only asked. */
  since: string | null
  /** The code of the link made for them. */
  code: string | null
}

export interface Roster {
  team: TeamRow
  /** In the team's own order. */
  members: readonly Member[]
}

/** An invite to a team: the one made for `member`, or the team's own, for anyone. */
export interface Invitation {
  roster: Roster
  member?: Member | undefined
}

/** The code of an invite: too long to guess. */
const CODE_LENGTH = 20

/** What the site calls someone's place in a team, for taking them out of it. */
export function memberId(team: Pick<TeamRow, 'id'>, player: Pick<PlayerRow, 'id'>): string {
  return aliasOf(team.id, player.id)
}

/**
 * The teams, who is in them and who was asked. A player is in one team at a time. The one who has been in longest looks
 * after it; at first that is whoever made it. A team ends with its last player.
 */
export class Rosters {
  readonly #db: Store
  readonly #clock: Clock
  readonly #hub: Hub
  readonly #players: Players
  readonly #videos: Videos

  constructor(options: { db: Store; clock: Clock; hub: Hub; players: Players; videos: Videos }) {
    this.#db = options.db
    this.#clock = options.clock
    this.#hub = options.hub
    this.#players = options.players
    this.#videos = options.videos
  }

  // ---------------------------------------------------------------- finding them

  /** The team this player is in. */
  of(playerId: string): Roster | undefined {
    return this.#roster('id = (SELECT team_id FROM team_members WHERE player_id = ? AND joined_at IS NOT NULL)', playerId)
  }

  /** The invites made for this player that they have not answered. */
  asking(playerId: string): { roster: Roster; code: string }[] {
    return this.#db
      .prepare<[string], { teamId: string; code: string }>(
        `SELECT teams.id AS teamId, team_members.invite_code AS code FROM team_members JOIN teams ON teams.id = team_id
         WHERE player_id = ? AND joined_at IS NULL AND team_members.invite_code IS NOT NULL ORDER BY made_at DESC`,
      )
      .all(playerId)
      .flatMap(({ teamId, code }) => {
        const roster = this.#roster('id = ?', teamId)
        return roster ? [{ roster, code }] : []
      })
  }

  /** What an invite's code opens. The one made for a player still finds them once they are in. */
  invitation(code: string): Invitation | undefined {
    const roster = this.#roster('invite_code = @code OR id = (SELECT team_id FROM team_members WHERE invite_code = @code)', { code })
    return roster && { roster, member: roster.members.find((member) => member.code === code) }
  }

  /** The one who looks after the team. */
  leadOf({ members }: Roster): Member | undefined {
    return members
      .filter(({ since }) => since !== null)
      .reduce<Member | undefined>((first, member) => (first?.since && first.since <= (member.since ?? '') ? first : member), undefined)
  }

  // ---------------------------------------------------------------- making and leaving

  /** Makes a team with the player in it, and asks the others in. */
  make(player: PlayerRow, { name, tag }: Pick<TeamRow, 'name' | 'tag'>, others: readonly { steamId: string; name: string }[]): Roster {
    const id = newId()
    const now = this.#clock().toISOString()
    this.#db.transaction(() => {
      if (this.of(player.id)) throw new Refusal(409, 'in-a-team')
      this.#db.prepare('INSERT INTO teams (id, name, tag, invite_code, made_at) VALUES (?, ?, ?, ?, ?)').run(id, name, tag, newId(CODE_LENGTH), now)
      this.#add(id, player.id, 0, null, now)
      others.forEach((other, index) => this.#add(id, this.#players.fromDemo(other.steamId, other.name).id, index + 1, newId(CODE_LENGTH), null))
    })()
    const roster = this.of(player.id) as Roster
    this.#tell(roster.members)
    return roster
  }

  /** What keeps a player from taking an invite. */
  blocks({ roster, member }: Invitation, player: PlayerRow): Invite['blocked'] {
    const own = this.of(player.id)
    if (own?.team.id === roster.team.id) return undefined
    if (member && member.player.id !== player.id) return 'not-yours'
    if (own) return 'in-a-team'
    return roster.members.length < TEAM_MAX || holds(roster, player.id) ? undefined : 'team-full'
  }

  /** The player takes an invite. Taking it twice changes nothing. */
  join(player: PlayerRow, code: string): void {
    const invitation = this.invitation(code)
    if (!invitation) throw notFound()
    const blocked = this.blocks(invitation, player)
    if (blocked) throw new Refusal(409, blocked)
    const { team } = invitation.roster
    const now = this.#clock().toISOString()
    if (holds(invitation.roster, player.id)) {
      this.#db.prepare('UPDATE team_members SET joined_at = coalesce(joined_at, ?) WHERE team_id = ? AND player_id = ?').run(now, team.id, player.id)
    } else {
      this.#add(team.id, player.id, 1 + this.#lastPlace(team.id), null, now)
    }
    this.#tell(this.of(player.id)?.members ?? [])
  }

  /** The player says no to an invite made for them. */
  decline(player: PlayerRow, code: string): void {
    const { roster, member } = this.invitation(code) ?? {}
    if (!roster || member?.player.id !== player.id || member.since !== null) throw notFound()
    this.#drop(roster, member)
  }

  /** The player goes. */
  leave(player: PlayerRow): void {
    const roster = this.of(player.id)
    const member = roster?.members.find((one) => one.player.id === player.id)
    if (!roster || !member) throw notFound()
    this.#drop(roster, member)
  }

  /** Takes someone out of the player's team, or takes back their invite. That is for the one who looks after it. */
  remove(player: PlayerRow, id: string): void {
    const roster = this.of(player.id)
    const member = roster?.members.find((one) => memberId(roster.team, one.player) === id)
    if (!roster || !member || this.leadOf(roster)?.player.id !== player.id) throw notFound()
    this.#drop(roster, member)
    // They knew the team's own link, which would let them back in.
    if (member.since !== null) this.#db.prepare('UPDATE teams SET invite_code = ? WHERE id = ?').run(newId(CODE_LENGTH), roster.team.id)
  }

  // ---------------------------------------------------------------- what changes for whom

  /** Something of this player's changed: everyone in a team with them, or in one that asked them in, may see it. */
  tellTeamsOf(playerId: string): void {
    const teams = this.#db.prepare<[string], { id: string }>('SELECT team_id AS id FROM team_members WHERE player_id = ?').all(playerId)
    for (const { id } of teams) this.tellTeam(id)
  }

  tellTeam(teamId: string): void {
    const members = this.#db.prepare<[string], { id: string }>('SELECT player_id AS id FROM team_members WHERE team_id = ? AND joined_at IS NOT NULL').all(teamId)
    for (const { id } of members) this.#hub.tell(id, 'team')
  }

  #tell(members: readonly Member[]): void {
    for (const { player } of members) this.#hub.tell(player.id, 'team')
  }

  // ---------------------------------------------------------------- inside

  #roster(where: string, value: string | { code: string }): Roster | undefined {
    const team = this.#db.prepare<unknown[], TeamRow>(`SELECT * FROM teams WHERE ${where}`).get(value)
    if (!team) return undefined
    const rows = this.#db
      .prepare<[string], PlayerRow & { since: string | null; code: string | null }>(
        `SELECT players.*, team_members.joined_at AS since, team_members.invite_code AS code
         FROM team_members JOIN players ON players.id = player_id WHERE team_id = ? ORDER BY place, player_id`,
      )
      .all(team.id)
    const names = distinct(rows.map((row) => row.name))
    return { team, members: rows.map(({ since, code, ...player }, index) => ({ player, name: names[index] ?? player.name, since, code })) }
  }

  #add(teamId: string, playerId: string, place: number, code: string | null, joinedAt: string | null): void {
    this.#db.prepare('INSERT INTO team_members (team_id, player_id, place, invite_code, joined_at) VALUES (?, ?, ?, ?, ?)').run(teamId, playerId, place, code, joinedAt)
  }

  #lastPlace(teamId: string): number {
    return this.#db.prepare<[string], { place: number }>('SELECT max(place) AS place FROM team_members WHERE team_id = ?').get(teamId)?.place ?? 0
  }

  /** Someone is no longer in the team, or not asked any more. What they made goes with them, and the last one in ends it. */
  #drop({ team, members }: Roster, gone: Member): void {
    this.#db.transaction(() => {
      this.#db.prepare('DELETE FROM team_members WHERE team_id = ? AND player_id = ?').run(team.id, gone.player.id)
      this.#videos.leaveTeam(gone.player.id, team.id)
      const isOver = !members.some((member) => member !== gone && member.since !== null)
      if (isOver) this.#db.prepare('DELETE FROM teams WHERE id = ?').run(team.id)
    })()
    this.#tell(members)
    this.#hub.tell(gone.player.id, 'studio')
  }
}

function holds({ members }: Roster, playerId: string): boolean {
  return members.some((member) => member.player.id === playerId)
}
