import type {
  Clip,
  ClipThread,
  Comment,
  CommunityFeed,
  Creator,
  CreatorPage,
  PublicProfile,
  PublicVideo,
  PublicVideoCard,
  PublicVideoPage,
  SearchResults,
  Showcase,
  TrendingPeriod,
  WeekTop,
} from '../contract.ts'
import { count, duration, known } from '../contract.ts'
import { before, DAY, dayOf, weekStart, type Clock } from '../lib/clock.ts'
import { mapName, type Matches } from '../matches/matches.ts'
import type { Stats } from '../matches/stats.ts'
import { containing, toPlayer, type PlayerRow, type Players } from '../players/players.ts'
import type { Store } from '../store/database.ts'
import type { Teammates } from '../team/teammates.ts'
import { isOfTeam, MONTAGE, TEAM_MONTAGE, type CommentRow, type PostedRow, type Videos } from '../videos/videos.ts'

/** How many of each the feed shows: what its rows hold on a desktop. */
const FEED = { trending: 6, montages: 6, fresh: 8, creators: 5 }
const MORE = 5
const SEARCH = { people: 6, clips: 24 }
const WEEK_CLIPS = 100
const PERIOD_DAYS: Readonly<Record<TrendingPeriod, number>> = { day: 1, week: 7, month: 30 }
/** A +rep says more than a view. */
const REP_WEIGHT = 5

/** Everything anyone can see: only what players posted, never what they kept private. */
export class Community {
  readonly #db: Store
  readonly #clock: Clock
  readonly #players: Players
  readonly #matches: Matches
  readonly #videos: Videos
  readonly #stats: Stats
  readonly #teammates: Teammates

  constructor(options: { db: Store; clock: Clock; players: Players; matches: Matches; videos: Videos; stats: Stats; teammates: Teammates }) {
    this.#db = options.db
    this.#clock = options.clock
    this.#players = options.players
    this.#matches = options.matches
    this.#videos = options.videos
    this.#stats = options.stats
    this.#teammates = options.teammates
  }

  // ---------------------------------------------------------------- the feed

  feed(period: TrendingPeriod, viewerId: string | undefined): CommunityFeed {
    const since = before(this.#clock, PERIOD_DAYS[period] * DAY)
    const montages = this.#posted(`kind = 'montage' ORDER BY views DESC, posted_at DESC LIMIT ?`, FEED.montages)
    const fresh = this.#posted(`kind = 'play' ORDER BY posted_at DESC LIMIT ?`, FEED.fresh)
    const clips = (rows: PostedRow[]) => rows.map((row) => this.#toClip(row, viewerId))
    return {
      trending: clips(this.#trending(since)),
      fragmovies: clips(montages),
      fresh: clips(fresh),
      creators: this.#players.popular(FEED.creators, viewerId).map((row) => this.#players.toCreator(row, viewerId)),
    }
  }

  /** A demo that says what the platform does: a posted montage, and the posted plays it is made of. */
  showcase(): Showcase | undefined {
    const montage = this.#posted(
      `key = ? AND (SELECT count(*) FROM videos p WHERE p.match_id = videos.match_id AND p.kind = 'play' AND p.posted_at IS NOT NULL) >= 2
       ORDER BY views + ${REP_WEIGHT} * rep DESC, posted_at DESC LIMIT ?`,
      MONTAGE,
      1,
    )[0]
    const match = montage && this.#matches.behind(montage)
    const player = montage && this.#players.byId(montage.player_id)
    if (!match || !player) return undefined
    const posted = this.#videos.ofMatch(match.id).filter((video) => video.posted_at !== null)
    return {
      player: toPlayer(player),
      match: this.#matches.toPublic(match, posted, posted.find((video) => video.best) ?? montage),
      plays: posted.filter((video) => video.kind === 'play').map((video) => this.#matches.toPlay(video, match)),
    }
  }

  /** What was posted this week, most +rep first, and last week's best of each kind of play. */
  week(viewerId: string | undefined): WeekTop {
    const thisWeek = weekStart(this.#clock())
    const lastWeek = new Date(thisWeek.getTime() - 7 * DAY)
    const between = (from: Date, to: Date) =>
      this.#posted(`kind = 'play' AND posted_at >= ? AND posted_at < ? ORDER BY rep DESC, views DESC, posted_at LIMIT ?`, from.toISOString(), to.toISOString(), WEEK_CLIPS)
    const winners = new Map<string, PostedRow>()
    for (const row of between(lastWeek, thisWeek)) {
      if (row.rep === 0) continue
      for (const kind of kindsOf(row)) if (!winners.has(kind)) winners.set(kind, row)
    }
    return {
      clips: between(thisWeek, new Date(thisWeek.getTime() + 7 * DAY)).map((row) => ({ clip: this.#toClip(row, viewerId), kinds: kindsOf(row) })),
      lastWeek: [...winners].map(([playKind, row]) => ({ playKind, clip: this.#toClip(row, viewerId) })),
    }
  }

  search(query: string, viewerId: string | undefined): SearchResults {
    const words = query.trim().slice(0, 100)
    if (!words) return { query, people: [], clips: [] }
    // "Dust 2" is the map dust2.
    const map = containing(words.toLowerCase().replace(/\s+/g, ''))
    const clips = this.#posted(
      `(title LIKE ? ESCAPE '\\' OR match_id IN (SELECT id FROM matches WHERE map_id LIKE ? ESCAPE '\\')
         OR player_id IN (SELECT id FROM players WHERE name LIKE ? ESCAPE '\\'))
       ORDER BY views + ${REP_WEIGHT} * rep DESC, posted_at DESC LIMIT ?`,
      containing(words),
      map,
      containing(words),
      SEARCH.clips,
    )
    return {
      query,
      people: this.#players.named(words, SEARCH.people).map((row) => this.#players.toCreator(row, viewerId)),
      clips: clips.map((row) => this.#toClip(row, viewerId)),
    }
  }

  // ---------------------------------------------------------------- one video

  thread(id: string, viewerId: string | undefined): ClipThread | undefined {
    const row = this.#videos.posted(id)
    if (!row) return undefined
    return {
      clip: this.#toClip(row, viewerId),
      repGiven: this.#videos.hasRep(id, viewerId),
      comments: this.#videos.comments(id).map((comment) => this.toComment(comment)),
      more: this.#others(row).slice(0, MORE).map((other) => this.#toClip(other, viewerId)),
    }
  }

  video(id: string, viewerId: string | undefined): PublicVideoPage | undefined {
    const row = this.#videos.posted(id)
    if (!row) return undefined
    const video: PublicVideo = {
      ...this.#toCard(row),
      facts: this.#facts(row),
      video: this.#videos.watch(row),
      rep: row.rep,
      repGiven: this.#videos.hasRep(id, viewerId),
      owner: this.#creator(row.player_id, viewerId),
      comments: this.#videos.comments(id).map((comment) => this.toComment(comment)),
    }
    const more = this.#others(row)
      .filter((other) => other.kind === 'play')
      .sort((a, b) => b.views - a.views)
      .slice(0, MORE)
    return { video, more: more.map((other) => this.#toCard(other)) }
  }

  toComment(row: CommentRow): Comment {
    const author = this.#players.byId(row.author_id)
    return { id: row.id, author: author ? toPlayer(author) : { id: '', name: 'Player' }, text: row.text, postedAt: row.written_at }
  }

  /** What a shared link says about a public video, for the preview other sites and chats show. */
  preview(id: string): { title: string; line: string; row: PostedRow } | undefined {
    const row = this.#videos.posted(id)
    if (!row) return undefined
    const name = this.#creator(row.player_id, undefined).name
    const who = isOfTeam(row) ? `${name}’s team` : name
    const map = this.#mapOf(row)
    const what =
      row.kind === 'montage'
        ? `${count(this.#playsIn(row), 'play')} in ${duration(row.duration_sec)}`
        : `${row.kills > 0 ? `${count(row.kills, 'kill')} in round` : 'round'} ${row.round}`
    return { title: row.title, line: `${who}${map ? ` on ${map}` : ''}, ${what}.`, row }
  }

  // ---------------------------------------------------------------- one person

  creator(handle: string, viewerId: string | undefined): CreatorPage | undefined {
    const player = this.#players.byHandle(handle)
    if (!player) return undefined
    const { plays, montages } = this.#postedBy(player, viewerId)
    return { creator: this.#players.toCreator(player, viewerId), wins: [], clips: plays, videos: montages }
  }

  /** A player's own page. Their numbers come only if they show them, except to the player. */
  profile(handle: string, viewerId: string | undefined): PublicProfile | undefined {
    const player = this.#players.byHandle(handle)
    if (!player) return undefined
    const stats = player.show_stats === 1 || player.id === viewerId ? this.#stats.profile(player.id) : undefined
    return { player: this.#players.toCreator(player, viewerId), ...this.#postedBy(player, viewerId), ...(stats ? { stats } : {}) }
  }

  // ---------------------------------------------------------------- inside

  /** Posted videos picked by the end of a query: conditions, then the order and how many. */
  #posted(rest: string, ...values: (string | number)[]): PostedRow[] {
    return this.#db.prepare<unknown[], PostedRow>(`SELECT * FROM videos WHERE posted_at IS NOT NULL AND ${rest}`).all(...values)
  }

  /** The plays with the most views and +rep since then; a new one with none yet counts too. */
  #trending(since: string): PostedRow[] {
    return this.#db
      .prepare<[string, string, number], PostedRow>(
        `SELECT v.* FROM videos v
         LEFT JOIN (SELECT video_id, sum(views + ${REP_WEIGHT} * rep) AS score FROM video_days WHERE day >= ? GROUP BY video_id) d ON d.video_id = v.id
         WHERE v.posted_at IS NOT NULL AND v.kind = 'play' AND (d.score > 0 OR v.posted_at >= ?)
         ORDER BY coalesce(d.score, 0) DESC, v.posted_at DESC LIMIT ?`,
      )
      .all(dayOf(since), since, FEED.trending)
  }

  #postedBy(player: PlayerRow, viewerId: string | undefined): { plays: Clip[]; montages: Clip[] } {
    const posted = this.#videos.postedBy(player.id)
    const clips = (kind: PostedRow['kind']) => posted.filter((row) => row.kind === kind).map((row) => this.#toClip(row, viewerId))
    return { plays: clips('play'), montages: clips('montage') }
  }

  #others(row: PostedRow): PostedRow[] {
    return this.#videos.postedBy(row.player_id).filter((other) => other.id !== row.id)
  }

  #creator(playerId: string, viewerId: string | undefined): Creator {
    const player = this.#players.byId(playerId)
    return player ? this.#players.toCreator(player, viewerId) : { id: '', name: 'Player', followers: 0, following: false }
  }

  #toClip(row: PostedRow, viewerId: string | undefined): Clip {
    const place = this.#matches.placeOf(row)
    return {
      id: row.id,
      kind: 'clip',
      title: row.title,
      creator: this.#creator(row.player_id, viewerId),
      gameId: place?.game_id ?? '',
      ...(place?.map_id ? { mapId: place.map_id } : {}),
      views: row.views,
      rep: row.rep,
      durationSec: Math.round(row.duration_sec),
      picture: this.#videos.picture(row),
      video: this.#videos.watch(row),
      postedAt: row.posted_at,
    }
  }

  #toCard(row: PostedRow): PublicVideoCard {
    return {
      id: row.id,
      kind: row.kind,
      title: row.title,
      picture: this.#videos.picture(row),
      durationSec: Math.round(row.duration_sec),
      views: row.views,
      postedAt: row.posted_at,
    }
  }

  /**
   * What the band over a video says under its title: "Inferno, round 17", "AK-47", "5 kills"; "Montage", "7 plays";
   * or "Team montage", "12 plays".
   * A play named by its weapon does not say it twice.
   */
  #facts(row: PostedRow): string[] {
    if (row.kind === 'montage') return [isOfTeam(row) ? 'Team montage' : 'Montage', count(this.#playsIn(row), 'play')]
    const weapon = !row.title.includes(row.weapon) && row.weapon
    return known(`${this.#mapOf(row)}, round ${row.round}`, weapon, row.kills > 0 && count(row.kills, 'kill'))
  }

  /** The map a video was played on, by its name; '' for a montage from several. */
  #mapOf(row: PostedRow): string {
    const { game_id = '', map_id } = this.#matches.placeOf(row) ?? {}
    return map_id === undefined ? '' : mapName({ game_id, map_id })
  }

  /** How many plays a montage holds: the player's in that match, everyone's on their side, or the ones it was put together from. */
  #playsIn(row: PostedRow): number {
    const match = this.#matches.behind(row)
    if (!match) return this.#videos.inMix(row.id).length
    if (row.key === TEAM_MONTAGE) return (this.#teammates.montageOf(match)?.players ?? []).flatMap(({ plays }) => plays).length
    return this.#videos.ofMatch(match.id).filter((video) => video.kind === 'play').length
  }
}

function kindsOf(row: PostedRow): string[] {
  return JSON.parse(row.kinds) as string[]
}
