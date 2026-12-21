import { games } from '../../../config/games'
import type {
  AimData,
  AreaRecord,
  FriendRecord,
  FriendsData,
  MapRecord,
  MatchStatsDetail,
  PositionMark,
  PositionsData,
  PositionsMap,
  RoundRecord,
  ScoreboardRow,
  StatsOverview,
  WeaponKills,
} from '../../../domain/stats'
import { recentChange, summarize } from '../../../domain/stats'
import type { GameId, Library, Match, Play } from '../../../domain/types'
import type { StatsData } from '../../areas/stats'
import type { SampleContext } from '../context'
import { hash } from '../simulate'
import { SEED_AIM, SEED_FRIENDS, SEED_MATCH_STATS, SEED_POSITIONS, SEED_TRUST, SEED_WEAPONS, type SeedRow } from './statsSeed'

/** Matches a map needs before it shows where the player kills. */
export const POSITIONS_NEED = 5

/** The sample player's usual team, and the names the pretend server gives the other side. */
const MATES = ['zyr0', 'mihu', 'kapa', 'd4n']
const OPPONENTS = ['kvlt', 'r1ver', 'm0ss', 'ash3', 'pyro', 'd1sc', 'hexa', 'wr4ith', 'lyn', 'oryx', 'brkn', 'vexx', 'echo', 'sn0w', 'tarn', 'kor', 'blitz', 'mav', 'n0va', 'rook']

/** The Stats area's sample answers, worked out from the library so every number agrees with it. */
export function createSampleStats(ctx: SampleContext): StatsData {
  const signedIn = () => {
    if (!ctx.isSignedIn()) throw new Error('Sign in to see your stats.')
  }
  const matchesOf = (library: Library, gameId: GameId) => library.matches.filter((match) => match.gameId === gameId)

  return {
    async getOverview(gameId) {
      signedIn()
      const library = ctx.library()
      const matches = matchesOf(library, gameId)
      const summary = summarize(matches)
      if (!summary) return undefined
      const change = recentChange(matches)
      const overview: StatsOverview = {
        gameId,
        matchIds: matches.map((match) => match.id),
        summary,
        maps: mapRecords(gameId, matches),
        weapons: weaponKills(matches, library.plays),
        trust: {
          level: SEED_TRUST.level,
          matchesFinished: matches.length,
          matchesPlayed: matches.length,
          teamkills: SEED_TRUST.teamkills,
          teamDamagePerMatch: SEED_TRUST.teamDamagePerMatch,
          afkRounds: SEED_TRUST.afkRounds,
        },
        bestPlayIds: bestPlays(matches, library.plays),
      }
      return change ? { ...overview, change } : overview
    },

    async getMatchStats(matchId) {
      signedIn()
      const library = ctx.library()
      const match = library.matches.find((m) => m.id === matchId)
      if (!match) return undefined
      const seed = SEED_MATCH_STATS[matchId]
      if (seed) {
        const row = (r: SeedRow) => scoreRow(r, r[0] === ctx.player.name)
        return {
          matchId,
          rounds: [...seed.results].map((result, i) => ({ won: result === 'W', kills: Number(seed.kills[i] ?? 0) })),
          team: seed.team.map(row),
          opponents: seed.opponents.map(row),
        }
      }
      return makeDetail(match, playsOf(match, library.plays), ctx.player.name)
    },

    async getPositions(gameId) {
      signedIn()
      const game = games.get(gameId)
      const counts = new Map<string, number>()
      for (const match of matchesOf(ctx.library(), gameId)) counts.set(match.mapId, (counts.get(match.mapId) ?? 0) + 1)
      const name = (mapId: string) => (game.maps.has(mapId) ? game.maps.get(mapId).name : mapId)
      const maps = [...counts.entries()]
        .sort((a, b) => b[1] - a[1] || name(a[0]).localeCompare(name(b[0])))
        .map(([mapId, matches]): PositionsMap => {
          const entry: PositionsMap = { mapId, matches, needed: POSITIONS_NEED }
          const seed = SEED_POSITIONS[mapId]
          const plan = game.maps.has(mapId) ? game.maps.get(mapId).plan : undefined
          if (matches < POSITIONS_NEED || !seed || !plan) return entry
          const zoneName = (zoneId: string) => plan.find((zone) => zone.id === zoneId)?.name ?? zoneId
          const areas: AreaRecord[] = seed.areas.map((area) => ({ ...area, name: zoneName(area.zoneId) }))
          const marks: PositionMark[] = seed.marks.map(([x, y, side, kind, zone]) => ({
            x,
            y,
            side: side === 0 ? 'T' : 'CT',
            kind: kind === 0 ? 'kill' : 'death',
            zoneId: seed.areas[zone]?.zoneId ?? '',
          }))
          return { ...entry, areas, marks }
        })
      return { gameId, maps } satisfies PositionsData
    },

    async getAim(gameId) {
      signedIn()
      const matches = matchesOf(ctx.library(), gameId)
      if (matches.length === 0) return undefined
      const change = recentChange(matches)
      return {
        gameId,
        duels: SEED_AIM.duels,
        // Changes need two windows of matches, as on the overview.
        measures: change ? SEED_AIM.measures : SEED_AIM.measures.map(({ id, value }) => ({ id, value })),
        ...(change ? { changeSize: change.size } : {}),
        reactionBins: SEED_AIM.reactionBins,
        medianMs: SEED_AIM.medianMs,
        placement: { medianDegrees: SEED_AIM.medianDegrees, marks: SEED_AIM.marks.map(([x, y]) => ({ x, y })) },
        fastest: SEED_AIM.fastest,
      } satisfies AimData
    },

    async getFriends(gameId) {
      signedIn()
      const summary = summarize(matchesOf(ctx.library(), gameId))
      const friends = SEED_FRIENDS.map(([name, rating, kd, adr, headshots, winRate, reaction, matches, together, togetherWon]): FriendRecord => {
        const you = name === ctx.player.name
        if (you && summary) {
          // The player's own row is their overview, so the two pages agree as matches come in.
          return {
            player: ctx.player,
            you,
            matches: summary.matches,
            together: 0,
            togetherWon: 0,
            values: {
              ...(summary.rating === undefined ? {} : { rating: summary.rating }),
              kd: summary.kd,
              ...(summary.adr === undefined ? {} : { adr: summary.adr }),
              ...(summary.headshots === undefined ? {} : { headshots: summary.headshots }),
              winRate: summary.winRate,
              reaction: SEED_AIM.medianMs,
            },
          }
        }
        const avatar = ctx.community.creator(name)?.avatar
        return {
          player: { id: name, name, ...(avatar ? { avatar } : {}) },
          you,
          matches,
          together,
          togetherWon,
          values: { rating, kd, adr, headshots, winRate, reaction },
        }
      })
      return { gameId, friends } satisfies FriendsData
    },
  }
}

// ------------------------------------------------------------------ the overview's parts

function playsOf(match: Match, plays: Readonly<Record<string, Play>>): Play[] {
  return match.playIds.flatMap((id) => (plays[id] ? [plays[id]] : []))
}

function mapRecords(gameId: GameId, matches: readonly Match[]): MapRecord[] {
  const game = games.get(gameId)
  const byMap = new Map<string, MapRecord>()
  for (const match of matches) {
    const record = byMap.get(match.mapId) ?? { mapId: match.mapId, matches: 0, won: 0, lost: 0 }
    record.matches += 1
    if (match.score.us > match.score.them) record.won += 1
    else record.lost += 1
    byMap.set(match.mapId, record)
  }
  const name = (mapId: string) => (game.maps.has(mapId) ? game.maps.get(mapId).name : mapId)
  return [...byMap.values()].sort((a, b) => b.matches - a.matches || name(a.mapId).localeCompare(name(b.mapId)))
}

/** The weapon group a play's weapon counts under: "M4A1-S" counts as "M4A4 / M4A1-S". */
function weaponGroup(weapon: string): number {
  const found = SEED_WEAPONS.findIndex((group) => group === weapon || group.split(' / ').includes(weapon))
  return found >= 0 ? found : SEED_WEAPONS.length - 1
}

/** Kills per weapon. A match without its own count gives its plays' kills to their weapons and the rest as the player usually does. */
function weaponKills(matches: readonly Match[], plays: Readonly<Record<string, Play>>): WeaponKills[] {
  const seeded = matches.flatMap((match) => (SEED_MATCH_STATS[match.id] ? [SEED_MATCH_STATS[match.id]?.weapons ?? []] : []))
  const usual = SEED_WEAPONS.map((_, i) => seeded.reduce((sum, w) => sum + (w[i] ?? 0), 0))
  const usualTotal = usual.reduce((sum, n) => sum + n, 0) || 1
  const totals = SEED_WEAPONS.map(() => 0)
  for (const match of matches) {
    const own = SEED_MATCH_STATS[match.id]?.weapons
    if (own) {
      own.forEach((kills, i) => (totals[i] = (totals[i] ?? 0) + kills))
      continue
    }
    let rest = match.stats.kills
    for (const play of playsOf(match, plays)) {
      const i = weaponGroup(play.weapon)
      totals[i] = (totals[i] ?? 0) + play.kills
      rest -= play.kills
    }
    // The rest in the player's usual shares, largest remainders first, so the kills add up.
    const shares = usual.map((n, i) => ({ i, exact: (Math.max(0, rest) * n) / usualTotal }))
    let left = Math.max(0, rest) - shares.reduce((sum, s) => sum + Math.floor(s.exact), 0)
    for (const s of [...shares].sort((a, b) => (b.exact % 1) - (a.exact % 1))) {
      totals[s.i] = (totals[s.i] ?? 0) + Math.floor(s.exact) + (left > 0 ? 1 : 0)
      left -= 1
    }
  }
  return SEED_WEAPONS.flatMap((weapon, i) => ((totals[i] ?? 0) > 0 ? [{ weapon, kills: totals[i] ?? 0 }] : []))
}

/** Best plays first, then the most kills, then the newest match. */
function bestPlays(matches: readonly Match[], plays: Readonly<Record<string, Play>>): string[] {
  const ranked = matches.flatMap((match, order) => playsOf(match, plays).map((play) => ({ play, order })))
  ranked.sort((a, b) => Number(b.play.best) - Number(a.play.best) || b.play.kills - a.play.kills || a.order - b.order)
  return ranked.map(({ play }) => play.id)
}

// ------------------------------------------------------------------ one match

function scoreRow([name, kills, deaths, assists, adr, headshots, kast, rating]: SeedRow, you: boolean): ScoreboardRow {
  return { name, you, kills, deaths, assists, adr, headshots, kast, rating }
}

/** A stable sequence of numbers in [0, 1) from a seed: the same match always gets the same rounds. */
function random(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** n whole numbers in [lo, hi] that add up to total, as near as the bounds allow. */
function split(totalWanted: number, n: number, lo: number, hi: number, next: () => number): number[] {
  const goal = Math.max(n * lo, Math.min(n * hi, totalWanted))
  const out = Array.from({ length: n }, () => lo)
  let rest = goal - n * lo
  while (rest > 0) {
    const i = Math.floor(next() * n)
    if ((out[i] ?? hi) < hi) {
      out[i] = (out[i] ?? lo) + 1
      rest -= 1
    }
  }
  return out
}

/** The sample's rating: kills and survival per round, damage and assists. */
function sampleRating(kills: number, deaths: number, assists: number, adr: number, rounds: number): number {
  const x = 0.32 + (0.95 * kills) / rounds - (0.33 * deaths) / rounds + 0.0018 * adr + 0.01 * assists
  return Math.round(Math.max(0.42, Math.min(1.85, x)) * 100) / 100
}

/** Rounds and scoreboards for a match the pretend server read during the visit. */
function makeDetail(match: Match, plays: readonly Play[], playerName: string): MatchStatsDetail {
  const next = random(hash(match.id))
  const pick = (n: number) => Math.floor(next() * n)
  const between = (lo: number, hi: number) => lo + pick(hi - lo + 1)
  const rounds = match.score.us + match.score.them

  const kills = Array.from({ length: rounds }, () => 0)
  for (const play of plays) if (play.round >= 1 && play.round <= rounds) kills[play.round - 1] = play.kills
  const free = kills.flatMap((k, i) => (k === 0 ? [i] : []))
  let rest = Math.min(match.stats.kills - kills.reduce((sum, k) => sum + k, 0), free.length * 2)
  while (rest > 0 && free.length > 0) {
    const i = free[pick(free.length)] ?? 0
    if ((kills[i] ?? 0) < 2) {
      kills[i] = (kills[i] ?? 0) + 1
      rest -= 1
    }
  }

  const results = [...Array.from({ length: match.score.us }, () => true), ...Array.from({ length: match.score.them }, () => false)]
  for (let i = results.length - 1; i > 0; i -= 1) {
    const j = pick(i + 1)
    ;[results[i], results[j]] = [results[j] ?? false, results[i] ?? false]
  }
  // A round with a play was won.
  const playRounds = new Set(plays.map((play) => play.round - 1))
  for (const i of playRounds) {
    if (results[i] === false) {
      const j = results.findIndex((w, k) => w && !playRounds.has(k))
      if (j >= 0) {
        results[i] = true
        results[j] = false
      }
    }
  }
  const roundRecords: RoundRecord[] = results.map((w, i) => ({ won: w, kills: kills[i] ?? 0 }))

  const teamKills = [match.stats.kills, ...MATES.map(() => between(Math.floor(rounds * 0.42), Math.floor(rounds * 0.82)))]
  const teamDeaths = [match.stats.deaths, ...MATES.map(() => between(Math.floor(rounds * 0.5), Math.floor(rounds * 0.8)))]
  const names = [...OPPONENTS].sort(() => next() - 0.5).slice(0, 5)
  const oppDeaths = split(teamKills.reduce((s, k) => s + k, 0), 5, Math.floor(rounds * 0.35), rounds, next)
  const oppKills = split(teamDeaths.reduce((s, d) => s + d, 0), 5, Math.floor(rounds * 0.3), Math.floor(rounds * 1.1), next)

  const you: ScoreboardRow = {
    name: playerName,
    you: true,
    kills: match.stats.kills,
    deaths: match.stats.deaths,
    ...(match.stats.assists === undefined ? {} : { assists: match.stats.assists }),
    ...(match.stats.adr === undefined ? {} : { adr: match.stats.adr }),
    ...(match.stats.headshotKills === undefined || match.stats.kills === 0
      ? {}
      : { headshots: Math.round((match.stats.headshotKills / match.stats.kills) * 100) }),
    ...(match.stats.kast === undefined ? {} : { kast: match.stats.kast }),
    ...(match.stats.rating === undefined ? {} : { rating: match.stats.rating }),
  }
  const other = (name: string, k: number, d: number, kastLo: number, kastHi: number): ScoreboardRow => {
    const assists = between(2, 8)
    const adr = Math.round((k / rounds) * 128 + between(-6, 6))
    return { name, you: false, kills: k, deaths: d, assists, adr, headshots: between(28, 56), kast: between(kastLo, kastHi), rating: sampleRating(k, d, assists, adr, rounds) }
  }
  const team = [you, ...MATES.map((name, i) => other(name, teamKills[i + 1] ?? 0, teamDeaths[i + 1] ?? 0, 58, 82))]
  const opponents = names.map((name, i) => other(name, oppKills[i] ?? 0, oppDeaths[i] ?? 0, 55, 80))
  const byKills = (a: ScoreboardRow, b: ScoreboardRow) => b.kills - a.kills
  return { matchId: match.id, rounds: roundRecords, team: team.sort(byKills), opponents: opponents.sort(byKills) }
}
