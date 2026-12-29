import { count, playersWaiting } from '../contract.ts'
import type { Claim, DemoTeamMontage, MatchMate, MatchTeam, Picture, TeamPlay, TeamStep, VideoFiles } from '../contract.ts'
import type { Hub } from '../events/hub.ts'
import { byScore, type MatchFacts } from '../games/facts.ts'
import type { JobRow } from '../jobs/jobs.ts'
import { sameSecret } from '../lib/ids.ts'
import { notFound, Refusal } from '../lib/refusal.ts'
import { distinct } from '../lib/text.ts'
import { matchName, type Matches, type MatchRow } from '../matches/matches.ts'
import { cleanName, faceOf, hasJoined, NAMELESS, type PlayerRow, type Players } from '../players/players.ts'
import type { Store } from '../store/database.ts'
import { MONTAGE, TEAM_MONTAGE, type VideoRow, type Videos } from '../videos/videos.ts'

/** Someone on the player's side of a match they uploaded. */
export interface MateRow {
  match_id: string
  steam_id: string
  name: string
  place: number
  plays: number | null
}

/** Someone with plays in a demo's team montage. */
export interface InMontage {
  steamId: string
  name: string
  /** They have no account yet. */
  waits: boolean
  /** The code of the link that gives them their plays. */
  claimCode?: string | undefined
  plays: VideoRow[]
}

/** The job kind for the plays of a demo's teammates. It is about the same demo, after the player's own plays. */
export const TEAM_JOB = 'team'

/** Whether a line of a scoreboard is a person's. Bots have no account, and matches on a server without Steam have made-up ones. */
export function isPerson(steamId: string): boolean {
  return /^7656119\d{10}$/.test(steamId)
}

/** Four, and one who came in for one of them. */
const MOST_MATES = 5

/**
 * Teammates' plays. A demo shows the whole server, so one upload brings the plays of everyone on the player's side.
 * They belong to who made them: each match is saved in its own player's library, also when that player has not
 * signed in yet, and comes with a link to send them. The uploader can watch them and see how far they are, nothing more.
 *
 * The same match can come in from two of its players. What there is of it is found by its checksum, so it does not
 * matter whose demo it came from.
 */
export class Teammates {
  readonly #db: Store
  readonly #hub: Hub
  readonly #players: Players
  readonly #matches: Matches
  readonly #videos: Videos

  constructor(options: { db: Store; hub: Hub; players: Players; matches: Matches; videos: Videos }) {
    this.#db = options.db
    this.#hub = options.hub
    this.#players = options.players
    this.#matches = options.matches
    this.#videos = options.videos
  }

  // ---------------------------------------------------------------- who they are

  /** Remembers who was on the player's side of the match they uploaded. */
  remember(matchId: string, player: PlayerRow, facts: MatchFacts): void {
    const save = this.#db.prepare(
      `INSERT INTO mates (match_id, steam_id, name, place) VALUES (?, ?, ?, ?)
       ON CONFLICT (match_id, steam_id) DO UPDATE SET name = excluded.name, place = excluded.place`,
    )
    facts.team
      .filter((row) => row.steamId !== player.steam_id && isPerson(row.steamId))
      .sort(byScore)
      .slice(0, MOST_MATES)
      .forEach((row, place) => save.run(matchId, row.steamId, cleanName(row.name) || NAMELESS, place))
  }

  /** The teammates of a match someone uploaded; none of one that a teammate brought. */
  of(matchId: string): MateRow[] {
    return this.#db.prepare<[string], MateRow>('SELECT * FROM mates WHERE match_id = ? ORDER BY place').all(matchId)
  }

  /** Records how many plays the engine found for a teammate. */
  found(matchId: string, steamId: string, plays: number): void {
    this.#db.prepare('UPDATE mates SET plays = ? WHERE match_id = ? AND steam_id = ?').run(plays, matchId, steamId)
  }

  /** The newest work on the teammates' plays of this match, whoever uploaded it. */
  job(checksum: string): JobRow | undefined {
    return this.#db
      .prepare<[string, string], JobRow>(
        `SELECT jobs.* FROM jobs JOIN demos ON demos.id = jobs.subject_id JOIN matches ON matches.id = demos.match_id
         WHERE jobs.kind = ? AND matches.checksum = ? ORDER BY jobs.created_at DESC, jobs.rowid DESC LIMIT 1`,
      )
      .get(TEAM_JOB, checksum)
  }

  /** Whether more plays of this match are on their way, from anyone's copy of its demo. */
  coming(checksum: string): boolean {
    const job = this.job(checksum)
    if (job?.state === 'queued' || job?.state === 'running') return true
    return (
      this.#db.prepare(`SELECT 1 FROM demos JOIN matches ON matches.id = demos.match_id WHERE matches.checksum = ? AND demos.state = 'processing'`).get(checksum) !==
      undefined
    )
  }

  /** How many plays someone has in a match, the ones on their way included; undefined when nobody looked. */
  playsOf(steamId: string, checksum: string): number | undefined {
    const account = this.#players.bySteamId(steamId)
    const theirs = account && this.#matches.find(account.id, checksum)
    return theirs ? this.#videos.playsIn(theirs.id) : this.#foundBefore(steamId, checksum)
  }

  /** Whether this player uploaded a demo of the match and was on that person's side in it. */
  playedWith(playerId: string, checksum: string, steamId: string): boolean {
    return (
      this.#db
        .prepare('SELECT 1 FROM mates JOIN matches ON matches.id = mates.match_id WHERE matches.player_id = ? AND matches.checksum = ? AND mates.steam_id = ?')
        .get(playerId, checksum, steamId) !== undefined
    )
  }

  // ---------------------------------------------------------------- what changes for whom

  /** Tells everyone who sees this match with its team that something about the team changed. */
  tell(checksum: string): void {
    this.#tell('matches.checksum = ?', checksum)
  }

  /** A player signed in for the first time: their plays have their owner now, and who uploaded them sees it. */
  joined(player: PlayerRow): void {
    this.#tell('mates.steam_id = ?', player.steam_id)
  }

  #tell(where: string, value: string): void {
    const uploaders = this.#db
      .prepare<[string], { id: string }>(`SELECT DISTINCT matches.player_id AS id FROM mates JOIN matches ON matches.id = mates.match_id WHERE ${where}`)
      .all(value)
    for (const { id } of uploaders) this.#hub.tell(id, 'team')
  }

  // ---------------------------------------------------------------- the uploader's side

  /** The team of one of the player's matches; null when there is none to show. */
  matchTeam(player: PlayerRow, matchId: string): MatchTeam | null {
    const match = this.#matches.byId(matchId)
    if (match?.player_id !== player.id) throw notFound()
    const step = this.#step(match)
    // Nobody looked at them, and nobody will: there is nothing true to say about their plays.
    const mates = this.#mates(player, match).filter((mate) => mate.found !== undefined || step !== undefined)
    if (mates.length === 0) return null

    const own = this.#readyPlays(match).map((video) => this.#toTeamPlay(video, match, player.name))
    // Array sorts keep ties as they were: the player's own play first, then the teammates' in order.
    const all = [...own, ...mates.flatMap((mate) => mate.plays)].sort((a, b) => a.round - b.round)
    const montage = this.#ready(match, TEAM_MONTAGE)
    return {
      matchId,
      mates,
      plays: Object.fromEntries(all.map((play) => [play.id, play])),
      ...(montage
        ? {
            montage: {
              ...this.#toMontage(montage),
              playIds: all.map((play) => play.id),
              players: [...(own.length > 0 ? [player.name] : []), ...mates.filter((mate) => mate.plays.length > 0).map((mate) => mate.name)],
            },
          }
        : {}),
      ...(step ? { step } : {}),
    }
  }

  /**
   * The team montage of the demo behind a match, once it is out, and who has plays in it, its player first.
   */
  montageOf(match: MatchRow): { video: VideoRow; players: InMontage[] } | undefined {
    const video = this.#ready(match, TEAM_MONTAGE)
    const owner = this.#players.byId(match.player_id)
    if (!video || !owner) return undefined
    const mates = this.of(match.id).map(({ steam_id, name }): InMontage => {
      const account = this.#players.bySteamId(steam_id)
      const theirs = account && this.#matches.find(account.id, match.checksum)
      return { steamId: steam_id, name, waits: !hasJoined(account), claimCode: theirs?.claim_code ?? undefined, plays: theirs ? this.#readyPlays(theirs) : [] }
    })
    const own: InMontage = { steamId: owner.steam_id, name: owner.name, waits: false, plays: this.#readyPlays(match) }
    return { video, players: [own, ...mates].filter(({ plays }) => plays.length > 0) }
  }

  /** A team montage shows other people's plays, so it can be posted once each of them has theirs. */
  checkPosting(player: PlayerRow, videoId: string): void {
    const video = this.#videos.own(player.id, videoId)
    const match = this.#matches.behind(video)
    if (video.key !== TEAM_MONTAGE || !match) return
    const names = playersWaiting(this.#mates(player, match))
    if (names.length > 0) throw new Refusal(409, 'team-waits', { names })
  }

  #mates(player: PlayerRow, match: MatchRow): MatchMate[] {
    const rows = this.of(match.id)
    const names = distinct(rows.map((row) => row.name), [player.name])
    return rows.map((row, index) => {
      const name = names[index] ?? row.name
      const account = this.#players.bySteamId(row.steam_id)
      const onPlatform = hasJoined(account)
      const theirs = account && this.#matches.find(account.id, match.checksum)
      const plays = theirs ? this.#readyPlays(theirs).map((video) => this.#toTeamPlay(video, match, name)) : []
      const found = this.playsOf(row.steam_id, match.checksum)
      const claimCode = !onPlatform && plays.length > 0 && theirs?.claim_code
      return {
        name,
        ...(onPlatform ? faceOf(account) : {}),
        onPlatform,
        ...(found === undefined ? {} : { found }),
        plays,
        ...(claimCode ? { claimCode } : {}),
      }
    })
  }

  /** How many plays the engine found for someone in this match, for whichever of its uploads it looked. */
  #foundBefore(steamId: string, checksum: string): number | undefined {
    const row = this.#db
      .prepare<[string, string], { plays: number | null }>(
        'SELECT max(mates.plays) AS plays FROM mates JOIN matches ON matches.id = mates.match_id WHERE mates.steam_id = ? AND matches.checksum = ?',
      )
      .get(steamId, checksum)
    return row?.plays ?? undefined
  }

  #step(match: MatchRow): TeamStep | undefined {
    const job = this.job(match.checksum)
    if (job?.state === 'running') return job.step ? (JSON.parse(job.step) as TeamStep) : { kind: 'finding' }
    // Their turn comes once the player's own plays are out.
    if (job?.state === 'queued' || (match.done_at === null && job?.state !== 'done')) return { kind: 'waiting' }
    return undefined
  }

  // ---------------------------------------------------------------- the teammate's side

  /** What the link shows to whoever opens it. */
  claim(code: string, viewerId: string | undefined): Claim {
    const claimed = this.#claimed(code)
    if (!claimed) throw notFound()
    const { match, owner, videos } = claimed
    const state = owner.id === viewerId ? 'yours' : owner.joined_at === null ? 'open' : 'taken'
    const from = this.#uploader(match)
    const montage = this.#ready(match, MONTAGE)
    const plays = videos.map((video) => ({ ...this.#matches.toPlay(video, match), by: owner.name }))
    return {
      code,
      name: owner.name,
      ...(from ? { from } : {}),
      match: this.#matches.toFacts(match),
      state,
      // Once they have their player, they are private like any other.
      plays: state === 'taken' ? [] : state === 'open' ? plays.map((play) => openWith(code, play)) : plays,
      ...(state === 'yours' && montage ? { montage: this.#toMontage(montage) } : {}),
    }
  }

  /** What a chat shows of the link, for the preview it makes; nothing once the plays have their player. */
  preview(code: string): { title: string; line: string } | undefined {
    const claimed = this.#claimed(code)
    if (!claimed || claimed.owner.joined_at !== null) return undefined
    const { match, owner, videos } = claimed
    const from = this.#uploader(match)
    return {
      title: `${owner.name}, you have ${count(videos.length, 'play')}`,
      line: from ? `From ${from}’s demo of ${matchName(match)}` : `From ${matchName(match)}`,
    }
  }

  /** The match behind a link, its player and their finished plays, best first. */
  #claimed(code: string): { match: MatchRow; owner: PlayerRow; videos: VideoRow[] } | undefined {
    const match = this.#matches.byClaim(code)
    const owner = match && this.#players.byId(match.player_id)
    const videos = match ? this.#readyPlays(match).sort((a, b) => b.weight - a.weight) : []
    return owner && videos.length > 0 ? { match, owner, videos } : undefined
  }

  #uploader(match: MatchRow): string | undefined {
    return match.uploaded_by === null ? undefined : this.#players.byId(match.uploaded_by)?.name
  }

  /**
   * A private play, for someone who may watch it though it is not theirs: whoever uploaded a demo of that match and
   * played with them, or whoever holds the link while it waits for its player.
   */
  watchable(videoId: string, viewerId: string | undefined, code: string | undefined): VideoRow | undefined {
    const video = this.#videos.byId(videoId)
    const match = video && this.#matches.behind(video)
    const owner = match && this.#players.byId(match.player_id)
    if (!owner || !video.ready_at || video.kind !== 'play') return undefined
    if (code && match.claim_code && owner.joined_at === null && sameSecret(code, match.claim_code)) return video
    return viewerId !== undefined && this.playedWith(viewerId, match.checksum, owner.steam_id) ? video : undefined
  }

  // ---------------------------------------------------------------- inside

  #readyPlays(match: MatchRow): VideoRow[] {
    return this.#videos.ofMatch(match.id).filter((video) => video.kind === 'play')
  }

  #ready(match: MatchRow, key: string): VideoRow | undefined {
    const video = this.#videos.named(match.id, key)
    return video?.ready_at ? video : undefined
  }

  /** A play as the uploader's page needs it: in their match, and nobody's best. */
  #toTeamPlay(video: VideoRow, match: MatchRow, by: string): TeamPlay {
    return { ...this.#matches.toPlay(video, match), best: false, by }
  }

  #toMontage(video: VideoRow): Pick<DemoTeamMontage, 'id' | 'durationSec' | 'picture' | 'posted' | 'video'> {
    return {
      id: video.id,
      durationSec: Math.round(video.duration_sec),
      picture: this.#videos.picture(video),
      posted: video.posted_at !== null,
      video: this.#videos.watch(video),
    }
  }
}

/** A play whose files open with a link's code: whoever holds the link has no account that could open them. */
export function openWith(code: string, play: TeamPlay): TeamPlay {
  const open = (address: string) => `${address}?${new URLSearchParams({ code })}`
  const picture: Picture = { ...play.picture, src: open(play.picture.src) }
  const video: VideoFiles = Object.fromEntries(Object.entries(play.video ?? {}).flatMap(([format, address]) => (address ? [[format, open(address)]] : [])))
  return { ...play, picture, video }
}
