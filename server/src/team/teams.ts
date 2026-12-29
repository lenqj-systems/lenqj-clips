import { autoTag, montageOfMatch, names, recordOf } from '../contract.ts'
import type { Invite, MatchFacts, ScoreLine, TeamLine, TeamMember, TeamMontage, TeamPlay, WaitingInvite, WireTeam, WireTeamMatch } from '../contract.ts'
import { notFound, Refusal } from '../lib/refusal.ts'
import { matchName, type BoardLine, type Matches, type MatchRow } from '../matches/matches.ts'
import { faceOf, hasJoined, type PlayerRow } from '../players/players.ts'
import type { Montages } from '../studio/montages.ts'
import type { Part, VideoRow, Videos } from '../videos/videos.ts'
import { gameId, type Game, type Games } from './games.ts'
import { memberId, type Invitation, type Member, type Roster, type Rosters } from './rosters.ts'
import { openWith, type Teammates } from './teammates.ts'

/** How many plays an invite shows of whoever it is for. */
const PLAYS_SHOWN = 3

/** A play of the team's: as the pages show it, and the video behind it. */
interface Played {
  play: TeamPlay
  video: VideoRow
}

/** How a private file is asked for. */
interface Asking {
  /** To keep, not only to watch. */
  toKeep: boolean
  /** The code of a link that may open it. */
  code: string | undefined
}

/**
 * The pages of a team, all of it worked out from the matches its players have: which are the team's, the plays in them
 * and the montages. Who is in the team watches the others' plays from its matches. They stay whose they are: only the
 * player who made them downloads or posts them.
 */
export class Teams {
  readonly #matches: Matches
  readonly #videos: Videos
  readonly #teammates: Teammates
  readonly #rosters: Rosters
  readonly #games: Games
  readonly #montages: Montages

  constructor(options: { matches: Matches; videos: Videos; teammates: Teammates; rosters: Rosters; games: Games; montages: Montages }) {
    this.#matches = options.matches
    this.#videos = options.videos
    this.#teammates = options.teammates
    this.#rosters = options.rosters
    this.#games = options.games
    this.#montages = options.montages
  }

  // ---------------------------------------------------------------- the team's own pages

  /** The player's team, as they see it; null while they have none. */
  of(player: PlayerRow): WireTeam | null {
    const roster = this.#rosters.of(player.id)
    if (!roster) return null
    const { team, members } = roster
    const games = this.#games.of(roster, player.id)
    const played = new Map(games.map((game) => [game.id, this.#plays(game, player)]))
    return {
      id: team.id,
      name: team.name,
      tag: team.tag,
      members: members.map((member) => toMember(roster, member, player)),
      inviteCode: team.invite_code,
      lead: this.#rosters.leadOf(roster)?.player.id === player.id,
      matches: games.map((game) => this.#toMatch(game, played.get(game.id) ?? [])),
      plays: Object.fromEntries([...played.values()].flat().map(({ play }) => [play.id, play])),
      montages: [...this.#madeHere(roster, player), ...games.flatMap((game) => this.#fromDemo(game, player) ?? [])].sort((a, b) =>
        b.madeAt.localeCompare(a.madeAt),
      ),
    }
  }

  /**
   * Starts the montage of one of the team's matches, out of who is in, by whoever asks. One that is there, or on its
   * way, is enough, except one that waits for somebody before it can be posted: they may never come.
   */
  async makeMontage(player: PlayerRow, matchId: string): Promise<void> {
    const roster = this.#rosters.of(player.id)
    const game = roster && this.#games.of(roster, player.id).find(({ id }) => id === matchId)
    if (!roster || !game) throw notFound()
    const joined = game.players.filter(({ since }) => since !== null).map(({ name }) => name)
    const plays = this.#plays(game, player)
    const picked = montageOfMatch(plays.map(({ play }) => play), joined).flatMap(({ id }) => plays.find(({ play }) => play.id === id)?.video ?? [])
    if (picked.length === 0) throw new Refusal(400, 'invalid', { problems: 'a team’s montage has plays of two or more of its players' })

    await this.#montages.checkRoom(picked)
    // From here on nothing waits: when two of the team ask at once, the second finds the first one's.
    const there = [...this.#madeHere(roster, player), this.#fromDemo(game, player)].some(
      (montage) => montage?.matchIds.includes(matchId) && montage.status.kind !== 'failed' && montage.waitsFor.length === 0,
    )
    if (there || this.#teammates.coming(game.match.checksum)) return
    this.#montages.start(player.id, picked, { title: `${matchName(game.match)} team montage`, teamId: roster.team.id })
  }

  // ---------------------------------------------------------------- invites

  /** The page behind an invite, for whoever opens it. */
  invite(code: string, viewer: PlayerRow | undefined): Invite {
    const invitation = this.#open(code, viewer)
    if (!invitation) throw notFound()
    const { roster, member } = invitation
    const games = this.#games.of(roster)
    const theirs = member ? this.#invited(member, games, viewer, code) : []
    const best = theirs.slice(0, PLAYS_SHOWN)
    const blocked = viewer && this.#rosters.blocks(invitation, viewer)
    return {
      ...this.#card(roster, games, code),
      ...(member ? { name: member.name } : {}),
      plays: best,
      playCount: theirs.length,
      matches: Object.fromEntries(games.filter(({ id }) => best.some((play) => play.matchId === id)).map((game) => [game.id, this.#facts(game)])),
      accepted: isIn(roster, viewer?.id),
      ...(blocked ? { blocked } : {}),
    }
  }

  /** The invites that wait for the player's answer. Who is in a team has no use for one. */
  waiting(player: PlayerRow): WaitingInvite[] {
    if (this.#rosters.of(player.id)) return []
    return this.#rosters.asking(player.id).map(({ roster, code }) => this.#card(roster, this.#games.of(roster), code))
  }

  /** What a chat shows of an invite, for the preview it makes; nothing once it means nothing. */
  preview(code: string): { title: string; line: string } | undefined {
    const invitation = this.#open(code, undefined)
    if (!invitation) return undefined
    const { roster, member } = invitation
    const joined = roster.members.filter(({ since }) => since !== null).map(({ name }) => name)
    return {
      title: member ? `${member.name}, join ${roster.team.name}` : `Join ${roster.team.name}`,
      line: `${names(joined)} ${joined.length === 1 ? 'is' : 'are'} in`,
    }
  }

  // ---------------------------------------------------------------- who may watch what

  /**
   * A private video, for someone who may have it because of a team: they are in it with whoever made the play, or it is the
   * team's montage. An invite's link opens the plays of who it is for, until they have an account that does.
   */
  shared(id: string, part: Part, viewerId: string | undefined, { toKeep, code }: Asking): VideoRow | undefined {
    const video = this.#videos.byId(id)
    if (!video) return undefined
    const roster = viewerId === undefined ? undefined : this.#rosters.of(viewerId)
    if (roster && video.team_id === roster.team.id) return video.ready_at !== null || part === 'poster' ? video : undefined

    const match = this.#matches.behind(video)
    if (!match || !video.ready_at) return undefined
    const between = roster && isIn(roster, video.player_id) && this.#games.has(roster, match)
    if (video.kind === 'montage') return between && this.#isWhole(match, video) ? video : undefined
    if (toKeep) return undefined
    return between || (code !== undefined && this.#opensFor(code, video, match)) ? video : undefined
  }

  #opensFor(code: string, video: VideoRow, match: MatchRow): boolean {
    const { roster, member } = this.#rosters.invitation(code) ?? {}
    return roster !== undefined && member?.player.id === video.player_id && !hasJoined(member.player) && this.#games.has(roster, match)
  }

  /** Whether this is the montage of a demo's team, and everyone in it has their plays: it could be public by now. */
  #isWhole(match: MatchRow, video: VideoRow): boolean {
    const montage = this.#teammates.montageOf(match)
    return montage?.video.id === video.id && !montage.players.some(({ waits }) => waits)
  }

  // ---------------------------------------------------------------- plays

  /**
   * The finished plays of a match that this player can watch, as they happened: those of everyone who is in the team. The
   * plays of who was only asked in are still theirs alone, and of whoever uploaded the demo.
   */
  #plays(game: Game, viewer: PlayerRow): Played[] {
    return game.players
      .filter(({ player, since }) => since !== null || this.#teammates.playedWith(viewer.id, game.match.checksum, player.steam_id))
      .flatMap((member) => this.#playsOf(member, game))
      .sort((a, b) => a.play.round - b.play.round)
  }

  #playsOf({ player, name }: Member, { id, match: { checksum } }: Game): Played[] {
    const match = this.#matches.find(player.id, checksum)
    if (!match) return []
    return this.#videos
      .ofMatch(match.id)
      .filter((video) => video.kind === 'play')
      .map((video) => ({ video, play: { ...this.#matches.toPlay(video, match), matchId: id, best: false, by: name } }))
  }

  /** The plays someone was asked in with, best first. They show to the one the link is for, whoever that turns out to be. */
  #invited(member: Member, games: readonly Game[], viewer: PlayerRow | undefined, code: string): TeamPlay[] {
    const isOpen = !hasJoined(member.player)
    if (!isOpen && member.player.id !== viewer?.id) return []
    return games
      .filter((game) => game.players.includes(member))
      .flatMap((game) => this.#playsOf(member, game))
      .sort((a, b) => b.video.weight - a.video.weight)
      .map(({ play }) => (isOpen ? openWith(code, play) : play))
  }

  // ---------------------------------------------------------------- montages

  /** The montages players made for the team. One that failed is only for its maker to know, and to try again. */
  #madeHere(roster: Roster, viewer: PlayerRow): TeamMontage[] {
    return this.#videos.madeFor(roster.team.id).flatMap((video) => {
      const by = roster.members.find(({ player }) => player.id === video.player_id)
      const status = this.#montages.status(video)
      if (!by || (status.kind === 'failed' && by.player.id !== viewer.id)) return []
      const plays = this.#videos.inMix(video.id)
      const matches = plays.flatMap((play) => this.#matches.behind(play) ?? [])
      const [first] = matches
      return {
        id: video.id,
        title: first ? matchName(first) : video.title,
        matchIds: [...new Set(matches.map(gameId))],
        playIds: plays.map((play) => play.id),
        players: roster.members.filter(({ player }) => plays.some((play) => play.player_id === player.id)).map(({ name }) => name),
        durationSec: Math.round(video.duration_sec),
        picture: this.#videos.picture(video),
        madeAt: video.created_at,
        status,
        ...(video.posted_at ? { postedAt: video.posted_at } : {}),
        by: by.name,
        waitsFor: [],
      }
    })
  }

  /**
   * The montage a demo of this match came with: the player's own demo, or one of a teammate's. That one shows other
   * people's plays too, so the team has it once each of them has theirs.
   */
  #fromDemo(game: Game, viewer: PlayerRow): TeamMontage | undefined {
    const own = ({ player }: Member) => player.id === viewer.id
    const owners = game.players.filter(({ since }) => since !== null).sort((a, b) => Number(own(b)) - Number(own(a)))
    for (const by of owners) {
      const match = this.#matches.find(by.player.id, game.match.checksum)
      const montage = match && this.#teammates.montageOf(match)
      if (!montage || (!own(by) && montage.players.some(({ waits }) => waits))) continue
      const { video, players } = montage
      const nameOf = (steamId: string) => game.lines.find((line) => line.steamId === steamId)?.name
      // The team's order, which is the order of the lines.
      const inIt = game.lines.filter(({ steamId }) => players.some((one) => one.steamId === steamId)).map(({ name }) => name)
      return {
        id: video.id,
        title: matchName(match),
        matchIds: [game.id],
        playIds: players.flatMap(({ plays }) => plays).sort((a, b) => a.round - b.round).map(({ id }) => id),
        players: inIt,
        durationSec: Math.round(video.duration_sec),
        picture: this.#videos.picture(video),
        madeAt: video.ready_at ?? video.created_at,
        status: { kind: 'ready', posted: video.posted_at !== null, video: this.#videos.watch(video) },
        ...(video.posted_at ? { postedAt: video.posted_at } : {}),
        by: by.name,
        waitsFor: players.flatMap(({ steamId, name, waits, claimCode }) => (waits ? [{ name: nameOf(steamId) ?? name, ...(claimCode ? { claimCode } : {}) }] : [])),
      }
    }
    return undefined
  }

  // ---------------------------------------------------------------- inside

  /** An invite that still means something to whoever opens it: the one made for a player is theirs alone once they are in. */
  #open(code: string, viewer: PlayerRow | undefined): Invitation | undefined {
    const invitation = this.#rosters.invitation(code)
    const isUsed = invitation?.member !== undefined && invitation.member.since !== null
    return isUsed && invitation.member?.player.id !== viewer?.id ? undefined : invitation
  }

  /** What every invite says of a team. */
  #card({ team, members }: Roster, games: readonly Game[], code: string): WaitingInvite {
    return {
      code,
      team: { name: team.name, tag: team.tag },
      members: members.filter(({ since }) => since !== null).map(({ name, player }) => ({ name, ...faceOf(player) })),
      record: recordOf(games.map(({ match }) => match)),
    }
  }

  /** The match as anyone can name it, by the team's own name for it. */
  #facts({ id, match }: Game): MatchFacts {
    return { ...this.#matches.toFacts(match), id }
  }

  #toMatch(game: Game, played: readonly Played[]): WireTeamMatch {
    const { match, detail } = game
    const { id: matchId, ...facts } = this.#facts(game)
    const best = played.reduce<Played | undefined>((best, one) => (best && best.video.weight >= one.video.weight ? best : one), undefined)
    return {
      ...facts,
      matchId,
      ...(best ? { picture: best.play.picture } : {}),
      ...(detail.opponent ? { opponent: { name: detail.opponent, tag: autoTag(detail.opponent) } } : {}),
      rounds: detail.rounds.map(({ won, side, buy, firstKill }) => ({ won, side, buy, firstKill })),
      lines: Object.fromEntries(game.lines.map((line) => [line.name, toTeamLine(line)])),
      them: detail.opponents.map(toScoreLine),
      plays: played.map(({ play }) => ({ by: play.by, playId: play.id, round: play.round })),
      ...(this.#teammates.coming(match.checksum) ? { coming: true } : {}),
    }
  }
}

function isIn({ members }: Roster, playerId: string | undefined): boolean {
  return members.some(({ player, since }) => player.id === playerId && since !== null)
}

function toMember({ team }: Roster, { player, name, since, code }: Member, viewer: PlayerRow): TeamMember {
  return {
    id: memberId(team, player),
    name,
    ...faceOf(player),
    you: player.id === viewer.id,
    status: since === null ? 'invited' : 'joined',
    ...(hasJoined(player) ? { handle: player.handle } : {}),
    ...(since === null && code !== null ? { inviteCode: code } : {}),
  }
}

/** A line without the account it belongs to. What the demo did not say counts as none. */
function toScoreLine({ name, kills, deaths, assists = 0, adr = 0, headshots = 0, kast = 0, rating = 0 }: BoardLine): ScoreLine {
  return { name, kills, deaths, assists, adr, headshots, kast, rating }
}

function toTeamLine(line: BoardLine): TeamLine {
  const { openingWon = 0, openingLost = 0, clutchesWon = 0, clutches = 0, flashAssists = 0 } = line
  return { ...toScoreLine(line), openingWon, openingLost, clutchesWon, clutches, flashAssists }
}
