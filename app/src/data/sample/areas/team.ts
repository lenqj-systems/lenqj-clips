import { games } from '../../../config/games'
import { matchTitle } from '../../../domain/library'
import {
  autoTag,
  cleanTag,
  coverPlay,
  TEAM_MATCH_PLAYERS,
  TEAM_MIN_OTHERS,
  TEAM_NAME_MAX,
  teamMontageLength,
  waitForJoin,
  type Buy,
  type Invite,
  type MemberStatus,
  type RoundFact,
  type Team,
  type TeamCandidates,
  type TeamMatch,
  type TeamMember,
  type TeamMontage,
  type TeamPlayRef,
} from '../../../domain/team'
import {
  bestFirst,
  demoMontageLength,
  playersWaiting,
  soloMontageLength,
  type Claim,
  type MatchFacts,
  type MatchMate,
  type MatchTeam,
  type TeamPlay,
} from '../../../domain/teammates'
import type { Match, Picture, Play } from '../../../domain/types'
import type { TeamData } from '../../areas/team'
import type { TeammatesData } from '../../areas/teammates'
import { Refused } from '../../refused'
import type { SampleContext } from '../context'
import { SAMPLE_PLAYER_ID } from '../seed'
import { hash } from '../simulate'
import { SAMPLE_TEAM, SAMPLE_TEAM_DEMOS, SAMPLE_TEAM_MATCHES, SAMPLE_TEAM_MONTAGES } from './team/seed'
import type { SeedDemoTeam, SeedMate, SeedMatePlay, SeedTeamMatch } from './team/seedTypes'

const BUYS: Record<string, Buy> = { p: 'pistol', e: 'eco', f: 'force', b: 'full' }
/** The teammates in every sample demo, in the order the demos list them. */
const MATES: readonly string[] = SAMPLE_TEAM.roster.filter((name) => name !== SAMPLE_PLAYER_ID)

interface TeamState {
  id: string
  name: string
  tag: string
  /** In the team's order; the player first. */
  members: { name: string; status: MemberStatus }[]
}

interface MontageState {
  id: string
  title: string
  matchIds: readonly string[]
  refs: readonly TeamPlayRef[]
  madeAt: string
  status: 'cutting' | 'ready'
  /** 0 to 1 while it is cut. */
  progress: number
}

/**
 * Teams and teammates from memory: both know the same five players. The sample starts with Late Round: zyr0 has an account and is in the team;
 * mihu, kapa and d4n are invited and have not signed up, so their plays wait behind their links.
 * Opening mihu's link and signing in gives mihu his plays and puts him in the team.
 */
export function createSampleTeam(ctx: SampleContext): { team: TeamData; teammates: TeammatesData } {
  const you = ctx.player.name
  const onPlatform = new Set<string>(SAMPLE_TEAM.onPlatform)
  const posted = new Set<string>()
  const postedAt = new Map<string, string>()
  let team: TeamState | null = {
    id: SAMPLE_TEAM.id,
    name: SAMPLE_TEAM.name,
    tag: SAMPLE_TEAM.tag,
    members: SAMPLE_TEAM.roster.map((name) => ({ name, status: name === you || onPlatform.has(name) ? 'joined' : 'invited' })),
  }
  let montages: MontageState[] = SAMPLE_TEAM_MONTAGES.map((seed) => ({
    id: seed.id,
    title: seed.title,
    matchIds: seed.matchIds,
    refs: seed.plays.map(([by, playId]) => ({ by, playId, round: 0 })),
    // "Made today": a little before the sample started.
    madeAt: seed.madeOn ? `${seed.madeOn}T18:00:00.000Z` : new Date(ctx.startedAt - 10 * 60_000).toISOString(),
    status: 'ready',
    progress: 1,
  }))
  /** Someone signed in on the team's own link: the sample has no one new to add, so it only remembers the yes. */
  let openJoined = false
  const timers = new Set<ReturnType<typeof setTimeout>>()
  ctx.onDispose(() => timers.forEach((timer) => clearTimeout(timer)))

  const later = (ms: number, run: () => void) => {
    const timer = setTimeout(() => {
      timers.delete(timer)
      run()
    }, ms)
    timers.add(timer)
  }
  /** Signing in takes a moment; held still, it happens at once. */
  const signInDelay = () =>
    new Promise<void>((resolve) => {
      if (ctx.paused) resolve()
      else later(ctx.tickMs, resolve)
    })
  const answer = <T>(value: T) => Promise.resolve(value)
  const refuse = (why: string) => Promise.reject(new Error(why))

  // ------------------------------------------------------------------ demos and their plays
  const matchById = (id: string) => ctx.library().matches.find((match) => match.id === id)
  const facts = (match: Match): MatchFacts => ({
    id: match.id,
    gameId: match.gameId,
    mapId: match.mapId,
    sourceId: match.sourceId,
    playedOn: match.playedOn,
    score: match.score,
  })

  const demoTeams = new Map<string, SeedDemoTeam>()
  const demoTeam = (match: Match): SeedDemoTeam => {
    const seeded = SAMPLE_TEAM_DEMOS[match.id]
    if (seeded) return seeded
    const known = demoTeams.get(match.id)
    if (known) return known
    const made = generateDemoTeam(match, ctx.library().plays)
    demoTeams.set(match.id, made)
    return made
  }

  const matePlay = (match: Match, name: string, seed: SeedMatePlay): TeamPlay => ({
    id: seed.id,
    matchId: match.id,
    gameId: match.gameId,
    mapId: match.mapId,
    tag: seed.tag,
    kinds: seed.kinds,
    title: seed.title,
    round: seed.round,
    weapon: seed.weapon,
    kills: seed.kills,
    durationSec: seed.secs,
    picture: seed.picture,
    best: false,
    by: name,
  })
  const ownPlay = (id: string): TeamPlay | undefined => {
    const play = ctx.library().plays[id]
    return play ? { ...play, by: you } : undefined
  }
  const matePlays = (match: Match, mate: SeedMate) => mate.plays.map((seed) => matePlay(match, mate.name, seed))

  // ------------------------------------------------------------------ links
  const code = (text: string) => hash(text).toString(36).padStart(7, '0').slice(0, 7)
  const claimCode = (matchId: string, name: string) => code(`claim:${matchId}:${name}`)
  const inviteCode = (teamId: string, name: string) => code(`invite:${teamId}:${name}`)

  const findClaim = (wanted: string): { match: Match; mate: SeedMate } | undefined => {
    for (const match of ctx.library().matches) {
      for (const mate of demoTeam(match).mates) {
        if (mate.plays.length > 0 && claimCode(match.id, mate.name) === wanted) return { match, mate }
      }
    }
    return undefined
  }

  // ------------------------------------------------------------------ one demo's team
  const matchTeam = (match: Match): MatchTeam => {
    const seed = demoTeam(match)
    const plays: Record<string, TeamPlay> = {}
    const mates: MatchMate[] = seed.mates.map((mate) => {
      const list = matePlays(match, mate)
      list.forEach((play) => (plays[play.id] = play))
      const on = onPlatform.has(mate.name)
      return {
        name: mate.name,
        onPlatform: on,
        found: list.length,
        plays: list,
        ...(!on && list.length > 0 ? { claimCode: claimCode(match.id, mate.name) } : {}),
      }
    })
    const mine = seed.mine.flatMap((id) => {
      const play = ownPlay(id)
      return play ? [play] : []
    })
    mine.forEach((play) => (plays[play.id] = play))
    // Round order; at a tie the player's own play first, then the demo's order.
    const all = [...mine, ...mates.flatMap((mate) => mate.plays)].sort((a, b) => a.round - b.round)
    const players = [...(mine.length ? [you] : []), ...mates.filter((mate) => mate.plays.length).map((mate) => mate.name)]
    const id = `tm-${match.id}`
    const montage =
      players.length >= 2 && all.length >= 2
        ? { id, playIds: all.map((play) => play.id), durationSec: demoMontageLength(all), picture: seed.cover, players, posted: posted.has(id) }
        : undefined
    return { matchId: match.id, mates, plays, ...(montage ? { montage } : {}) }
  }

  // ------------------------------------------------------------------ the team
  const teamMatch = (seed: SeedTeamMatch, match: Match): TeamMatch => ({
    matchId: match.id,
    gameId: match.gameId,
    mapId: match.mapId,
    sourceId: match.sourceId,
    playedOn: match.playedOn,
    score: match.score,
    picture: match.picture,
    ...(seed.opponent ? { opponent: seed.opponent } : {}),
    rounds: parseRounds(seed.rounds),
    lines: Object.fromEntries(
      Object.entries(seed.lines).map(([name, l]) => {
        const [kills = 0, deaths = 0, assists = 0, adr = 0, kast = 0, headshots = 0, rating = 0, ow = 0, ol = 0, cw = 0, cl = 0, fa = 0] = l
        return [
          name,
          {
            name,
            kills,
            deaths,
            assists,
            adr,
            kast,
            headshots,
            rating,
            openingWon: ow,
            openingLost: ol,
            clutchesWon: cw,
            clutches: cl,
            flashAssists: fa,
          },
        ]
      }),
    ),
    them: seed.them.map(([name, kills, deaths, assists, adr, headshots, kast, rating]) => ({ name, kills, deaths, assists, adr, headshots, kast, rating })),
    plays: seed.plays.map(([by, playId, round]) => ({ by, playId, round })),
  })

  const playOf = (match: Match, ref: Pick<TeamPlayRef, 'by' | 'playId'>): TeamPlay | undefined => {
    if (ref.by === you) return ownPlay(ref.playId)
    const mate = demoTeam(match).mates.find((m) => m.name === ref.by)
    const seed = mate?.plays.find((p) => p.id === ref.playId)
    return seed ? matePlay(match, ref.by, seed) : undefined
  }

  const memberNames = (state: TeamState) => state.members.map((member) => member.name)
  const invitedNames = (state: TeamState) => state.members.filter((m) => m.status === 'invited').map((m) => m.name)

  const teamMatches = (state: TeamState) => {
    const names = new Set(memberNames(state))
    return SAMPLE_TEAM_MATCHES.flatMap((seed) => {
      const match = matchById(seed.id)
      const present = Object.keys(seed.lines).filter((name) => names.has(name)).length
      if (!match || present < TEAM_MATCH_PLAYERS) return []
      const full = teamMatch(seed, match)
      return [{ ...full, plays: full.plays.filter((ref) => names.has(ref.by)) }]
    })
  }

  const buildTeam = (state: TeamState): Team => {
    const matches = teamMatches(state)
    const plays: Record<string, TeamPlay> = {}
    for (const tm of matches) {
      const match = matchById(tm.matchId)
      if (!match) continue
      for (const ref of tm.plays) {
        const play = playOf(match, ref)
        if (play) plays[play.id] = play
      }
    }
    const order = memberNames(state)
    const list: TeamMontage[] = montages
      .filter((m) => state.id === SAMPLE_TEAM.id || m.id.startsWith('mm-'))
      .flatMap((m) => {
        const refs = m.refs.filter((ref) => plays[ref.playId])
        const inIt = refs.flatMap((ref) => (plays[ref.playId] ? [plays[ref.playId] as TeamPlay] : []))
        if (!inIt.length) return []
        const players = order.filter((name) => refs.some((ref) => ref.by === name))
        const cover = coverPlay(inIt, you)
        const at = postedAt.get(m.id)
        return [
          {
            id: m.id,
            title: m.title,
            matchIds: m.matchIds,
            playIds: refs.map((ref) => ref.playId),
            players,
            durationSec: teamMontageLength(inIt),
            picture: cover?.picture ?? { src: '' },
            madeAt: m.madeAt,
            status: m.status,
            progress: m.progress,
            posted: posted.has(m.id),
            ...(at ? { postedAt: at } : {}),
          },
        ]
      })
      .sort((a, b) => b.madeAt.localeCompare(a.madeAt))
    const members: TeamMember[] = state.members.map((member) => ({
      name: member.name,
      ...(member.name === you && ctx.player.avatar ? { avatar: ctx.player.avatar } : {}),
      you: member.name === you,
      status: member.status,
      ...(member.status === 'invited' ? { inviteCode: inviteCode(state.id, member.name) } : {}),
    }))
    return { id: state.id, name: state.name, tag: state.tag, members, inviteCode: state.id, matches, plays, montages: list }
  }

  const blockedBy = (montage: TeamMontage, state: TeamState) => {
    const invited = new Set(invitedNames(state))
    return montage.players.filter((name) => invited.has(name))
  }

  const record = (state: TeamState) => {
    const matches = teamMatches(state)
    const won = matches.filter((m) => m.score.us > m.score.them).length
    return { won, lost: matches.length - won }
  }

  // ------------------------------------------------------------------ claims and invites
  const claimOf = (wanted: string): Claim | null => {
    const found = findClaim(wanted)
    if (!found) return null
    const { match, mate } = found
    const list = bestFirst(matePlays(match, mate), () => match.playedOn).map((play, index) => ({ ...play, best: index === 0 }))
    const first = list[0]
    if (!first) return null
    const id = `claim-${wanted}`
    return {
      code: wanted,
      name: mate.name,
      from: match.uploadedBy ?? you,
      match: facts(match),
      plays: list,
      montage: { id, durationSec: soloMontageLength(list), picture: first.picture, posted: posted.has(id) },
      state: onPlatform.has(mate.name) ? 'yours' : 'open',
    }
  }

  const joinPlayer = (name: string) => {
    onPlatform.add(name)
    if (team) team = { ...team, members: team.members.map((m) => (m.name === name ? { ...m, status: 'joined' } : m)) }
  }

  const inviteOf = (wanted: string): Invite | null => {
    if (!team) return null
    const state = team
    const named = state.members.find((m) => m.status === 'invited' && inviteCode(state.id, m.name) === wanted)
    // Once in, a player's own link still opens their page.
    const joinedNamed = named ?? state.members.find((m) => m.name !== you && inviteCode(state.id, m.name) === wanted)
    if (!joinedNamed && wanted !== state.id) return null
    const built = buildTeam(state)
    const name = joinedNamed?.name
    const theirs = name ? Object.values(built.plays).filter((play) => play.by === name) : []
    const playedOn = (id: string) => matchById(id)?.playedOn ?? ''
    const best = bestFirst(theirs, playedOn)
      .slice(0, 3)
      .map((play, index) => ({ ...play, best: index === 0 }))
    const matches = Object.fromEntries(
      best.flatMap((play) => {
        const match = matchById(play.matchId)
        return match ? [[match.id, facts(match)] as const] : []
      }),
    )
    return {
      code: wanted,
      team: { name: state.name, tag: state.tag },
      ...(name ? { name } : {}),
      members: state.members
        .filter((m) => m.status === 'joined' && m.name !== name)
        .map((m) => ({ name: m.name, ...(m.name === you && ctx.player.avatar ? { avatar: ctx.player.avatar } : {}) })),
      record: record(state),
      plays: best,
      playCount: theirs.length,
      matches,
      accepted: name ? state.members.some((m) => m.name === name && m.status === 'joined') : openJoined,
    }
  }

  // ------------------------------------------------------------------ answers
  const signedIn = () => (ctx.isSignedIn() ? null : refuse('Sign in to see your team.'))

  const teammates: TeammatesData = {
    getMatchTeam(matchId) {
      const out = signedIn()
      if (out) return out
      const match = matchById(matchId)
      return answer(match ? matchTeam(match) : null)
    },

    getClaim(wanted) {
      return answer(claimOf(wanted))
    },

    async acceptClaim(wanted) {
      const before = claimOf(wanted)
      if (!before) throw new Error('This link doesn’t work any more.')
      await signInDelay()
      joinPlayer(before.name)
      ctx.emit('team')
      const after = claimOf(wanted)
      if (!after) throw new Error('This link doesn’t work any more.')
      return after
    },

    setMontagePosted(id, next) {
      const out = signedIn()
      if (out) return out
      const claim = claimOf(id.replace(/^claim-/, ''))
      const match = matchById(id.replace(/^tm-/, ''))
      const ofTeam = match && matchTeam(match)
      if (claim?.state !== 'yours' && !ofTeam?.montage) return refuse('There is no such montage.')
      const names = playersWaiting(ofTeam?.mates ?? [])
      if (next && names.length) return Promise.reject(new Refused('team-waits', { names }))
      if (next) posted.add(id)
      else posted.delete(id)
      ctx.emit('team')
      return answer(undefined)
    },
  }

  const teams: TeamData = {
    getTeam() {
      const out = signedIn()
      if (out) return out
      return answer(team ? buildTeam(team) : null)
    },

    makeMatchMontage(matchId) {
      const out = signedIn()
      if (out) return out
      const state = team
      const match = matchById(matchId)
      const seed = SAMPLE_TEAM_MATCHES.find((m) => m.id === matchId)
      if (!state || !match || !seed) return refuse('This match isn’t one of the team’s.')
      const id = `mm-${matchId}`
      if (montages.some((m) => m.id === id || (m.matchIds.length === 1 && m.matchIds[0] === matchId))) return answer(undefined)
      const names = new Set(memberNames(state))
      montages = [
        ...montages,
        {
          id,
          title: matchTitle(match),
          matchIds: [matchId],
          refs: seed.plays.filter(([by]) => names.has(by)).map(([by, playId, round]) => ({ by, playId, round })),
          madeAt: new Date().toISOString(),
          status: 'cutting',
          progress: 0,
        },
      ]
      ctx.emit('team')
      // The cut moves on a quarter a tick; held still, it waits at the start.
      const step = () => {
        montages = montages.map((m) => {
          if (m.id !== id) return m
          const progress = Math.min(1, m.progress + 0.25)
          return progress < 1 ? { ...m, progress } : { ...m, progress, status: 'ready', madeAt: new Date().toISOString() }
        })
        ctx.emit('team')
        if (montages.some((m) => m.id === id && m.status === 'cutting')) later(ctx.tickMs, step)
      }
      if (!ctx.paused) later(ctx.tickMs, step)
      return answer(undefined)
    },

    setTeamMontagePosted(montageId, next) {
      const out = signedIn()
      if (out) return out
      if (!team) return refuse('Make a team first.')
      const montage = buildTeam(team).montages.find((m) => m.id === montageId)
      if (!montage || montage.status !== 'ready') return refuse('There is no such montage.')
      const waiting = blockedBy(montage, team)
      if (next && waiting.length) return refuse(waitForJoin(waiting))
      if (next) {
        posted.add(montageId)
        postedAt.set(montageId, new Date().toISOString())
      } else {
        posted.delete(montageId)
        postedAt.delete(montageId)
      }
      ctx.emit('team')
      return answer(undefined)
    },

    getTeamCandidates() {
      const out = signedIn()
      if (out) return out
      const matches = ctx.library().matches
      const candidates = MATES.map((name) => ({
        name,
        onPlatform: onPlatform.has(name),
        together: matches.filter((match) => demoTeam(match).mates.some((mate) => mate.name === name)).length,
      }))
      const window: TeamCandidates['matches'] = SAMPLE_TEAM_MATCHES.flatMap((seed) => {
        const match = matchById(seed.id)
        if (!match) return []
        const plays: Record<string, number> = Object.fromEntries(Object.keys(seed.lines).map((name) => [name, 0]))
        seed.plays.forEach(([by]) => (plays[by] = (plays[by] ?? 0) + 1))
        return [{ matchId: match.id, won: match.score.us > match.score.them, plays }]
      })
      return answer({ you, candidates, matches: window })
    },

    makeTeam(draft) {
      const out = signedIn()
      if (out) return out
      const name = draft.name.trim().slice(0, TEAM_NAME_MAX)
      const players = draft.players.filter((player) => MATES.includes(player))
      if (!name) return refuse('Add a name.')
      if (players.length < TEAM_MIN_OTHERS) return refuse('Pick at least two players.')
      const slug =
        name
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '') || 'team'
      const id = slug === SAMPLE_TEAM.id ? slug : `${slug}-${code(name)}`.slice(0, 40)
      // A new team: everyone is invited, the player is in. The sample keeps one team a player.
      const next: TeamState = {
        id,
        name,
        tag: cleanTag(draft.tag) || autoTag(name),
        members: [{ name: you, status: 'joined' }, ...players.map((player) => ({ name: player, status: 'invited' as const }))],
      }
      if (id !== SAMPLE_TEAM.id) montages = montages.filter((m) => !m.id.startsWith('mm-'))
      team = next
      ctx.emit('team')
      const invites = players.map((player) =>
        onPlatform.has(player) ? { name: player, sent: true } : { name: player, sent: false, code: inviteCode(id, player) },
      )
      return answer({ team: buildTeam(next), invites })
    },

    getInvite(wanted) {
      return answer(inviteOf(wanted))
    },

    async acceptInvite(wanted) {
      const before = inviteOf(wanted)
      if (!before) throw new Error('This invite doesn’t work any more.')
      await signInDelay()
      if (before.name) joinPlayer(before.name)
      else openJoined = true
      ctx.emit('team')
      const after = inviteOf(wanted)
      if (!after) throw new Error('This invite doesn’t work any more.')
      return after
    },
  }

  return { team: teams, teammates }
}

/** "WCp1LTf0…": four characters a round. */
function parseRounds(text: string): RoundFact[] {
  const rounds: RoundFact[] = []
  for (let i = 0; i + 3 < text.length; i += 4) {
    rounds.push({ won: text[i] === 'W', side: text[i + 1] === 'C' ? 'CT' : 'T', buy: BUYS[text[i + 2] ?? 'b'] ?? 'full', firstKill: text[i + 3] === '1' })
  }
  return rounds
}

/** What the four others cut in a demo the sample has no team for (one the player just uploaded). */
const GEN: readonly { tag: string; title: string; weapons: readonly string[]; kills: number; kinds: readonly string[]; secs: [number, number] }[] = [
  { tag: '3K', title: '3K {}', weapons: ['AK-47', 'M4A1-S'], kills: 3, kinds: ['3k'], secs: [12, 16] },
  { tag: '1v2', title: '1v2 {}', weapons: ['AK-47', 'M4A1-S'], kills: 2, kinds: ['clutch'], secs: [15, 21] },
  { tag: 'AWP', title: 'AWP double {}', weapons: ['AWP'], kills: 2, kinds: ['awp'], secs: [8, 10] },
  { tag: 'Deagle', title: 'Deagle double {}', weapons: ['Deagle'], kills: 2, kinds: ['pistol'], secs: [7, 9] },
  { tag: '4K', title: 'Four {}', weapons: ['AK-47', 'M4A4'], kills: 4, kinds: ['4k'], secs: [16, 20] },
]

function generateDemoTeam(match: Match, plays: Readonly<Record<string, Play>>): SeedDemoTeam {
  const next = randomFrom(hash(`team:${match.id}`))
  const pick = <T>(list: readonly T[]): T => list[Math.floor(next() * list.length)] as T
  const own = match.playIds.flatMap((id) => (plays[id] ? [plays[id]] : []))
  const taken = new Set(own.map((play) => play.round))
  const free = Array.from({ length: match.score.us + match.score.them }, (_, i) => i + 1).filter((round) => !taken.has(round))
  const map = games.find(match.gameId)?.maps.find(match.mapId)
  const pictures: readonly Picture[] = map?.pictures.length ? map.pictures : [match.picture]
  const spots = map?.spots.length ? map.spots : ['on A site', 'on B site', 'in mid']
  let k = 0
  const mates = MATES.map((name): SeedMate => {
    const list: SeedMatePlay[] = []
    const count = pick([0, 1, 1, 2])
    for (let i = 0; i < count && free.length; i += 1) {
      const round = free.splice(Math.floor(next() * free.length), 1)[0] ?? 1
      const kind = pick(GEN)
      const spot = spots[k % spots.length] ?? ''
      const picture = pictures[k % pictures.length] ?? match.picture
      list.push({
        id: `${match.id}-${name}${i}`,
        tag: kind.tag,
        title: kind.title.replace('{}', spot),
        round,
        weapon: pick(kind.weapons),
        secs: kind.secs[0] + Math.floor(next() * (kind.secs[1] - kind.secs[0] + 1)),
        picture,
        kills: kind.kills,
        kinds: kind.kinds,
      })
      k += 1
    }
    return { name, plays: list.sort((a, b) => a.round - b.round) }
  })
  const mine = [...own].sort((a, b) => b.kills - a.kills).slice(0, 3)
  const top = [...own, ...mates.flatMap((mate) => mate.plays)].sort((a, b) => b.kills - a.kills)[0]
  const cover = top?.picture ?? match.picture
  return { mine: mine.map((play) => play.id), cover, mates }
}

/** A small seeded random: the same demo always gets the same teammates' plays. */
function randomFrom(seed: number): () => number {
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
