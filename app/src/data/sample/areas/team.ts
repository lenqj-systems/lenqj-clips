import { games } from '../../../config/games'
import { matchTitle } from '../../../domain/library'
import { outcomeOf, recordOf } from '../../../domain/outcome'
import type { MontageStatus } from '../../../domain/studio'
import {
  autoTag,
  cleanTag,
  coverPlay,
  joinedNames,
  montageOfMatch,
  TEAM_MATCH_PLAYERS,
  TEAM_MIN_OTHERS,
  TEAM_NAME_MAX,
  teamMontageLength,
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
  type WaitingInvite,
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
import { Refused, type Reason } from '../../refused'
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
  refs: readonly Pick<TeamPlayRef, 'by' | 'playId'>[]
  madeAt: string
  step: Exclude<MontageStatus['kind'], 'failed'>
}

/** Where the sample starts: in Late Round, unless the player has no team yet, or was only asked into it. */
export type SampleTeamStart = 'none' | 'invited'

/**
 * Teams and teammates from memory: both know the same five players. The sample starts with Late Round: zyr0 has an account and is in the team;
 * mihu, kapa and d4n are invited and have not signed up, so their plays wait behind their links.
 * Opening mihu's link and signing in gives mihu his plays and puts him in the team.
 */
export function createSampleTeam(ctx: SampleContext, start?: SampleTeamStart): { team: TeamData; teammates: TeammatesData } {
  const you = ctx.player.name
  const onPlatform = new Set<string>(SAMPLE_TEAM.onPlatform)
  const posted = new Set<string>()
  const postedAt = new Map<string, string>()
  const lateRound: TeamState = {
    id: SAMPLE_TEAM.id,
    name: SAMPLE_TEAM.name,
    tag: SAMPLE_TEAM.tag,
    members: SAMPLE_TEAM.roster.map((name) => ({ name, status: (name === you && !start) || onPlatform.has(name) ? 'joined' : 'invited' })),
  }
  let team: TeamState | null = start ? null : lateRound
  /** The team that asked the player in and waits for an answer. */
  let asking: TeamState | null = start === 'invited' ? lateRound : null
  let montages: MontageState[] = SAMPLE_TEAM_MONTAGES.map((seed) => ({
    id: seed.id,
    title: seed.title,
    matchIds: seed.matchIds,
    refs: seed.plays.map(([by, playId]) => ({ by, playId })),
    // "Made today": a little before the sample started.
    madeAt: seed.madeOn ? `${seed.madeOn}T18:00:00.000Z` : new Date(ctx.startedAt - 10 * 60_000).toISOString(),
    step: 'ready',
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
  const refuse = (reason: Reason, details?: Refused['details']) => Promise.reject(new Refused(reason, details))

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
  const faceOf = (name: string) => (name === you && ctx.player.avatar ? { avatar: ctx.player.avatar } : {})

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

  const playsIn = (tm: TeamMatch): TeamPlay[] => {
    const match = matchById(tm.matchId)
    return match ? tm.plays.flatMap((ref) => playOf(match, ref) ?? []) : []
  }

  const montageStatus = (montage: MontageState): MontageStatus => {
    if (montage.step === 'ready') return { kind: 'ready', posted: postedAt.has(montage.id) }
    if (montage.step === 'making') return { kind: 'making' }
    return { kind: 'waiting', ahead: montages.slice(0, montages.indexOf(montage)).filter((other) => other.step !== 'ready').length }
  }

  /** The link to someone's plays, from the match a montage was cut from. */
  const linkOf = ({ matchIds: [matchId, another] }: MontageState, name: string) =>
    matchId && another === undefined ? { claimCode: claimCode(matchId, name) } : {}

  const buildTeam = (state: TeamState): Team => {
    const matches = teamMatches(state)
    const plays = Object.fromEntries(matches.flatMap(playsIn).map((play) => [play.id, play]))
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
            status: montageStatus(m),
            ...(at ? { postedAt: at } : {}),
            by: you,
            waitsFor: players.filter((name) => name !== you && !onPlatform.has(name)).map((name) => ({ name, ...linkOf(m, name) })),
          },
        ]
      })
      .sort((a, b) => b.madeAt.localeCompare(a.madeAt))
    const members: TeamMember[] = state.members.map(({ name, status }) => ({
      id: name,
      name,
      ...faceOf(name),
      you: name === you,
      status,
      ...(name === you || onPlatform.has(name) ? { handle: name === you ? ctx.player.id : name.toLowerCase() } : {}),
      ...(status === 'invited' ? { inviteCode: inviteCode(state.id, name) } : {}),
    }))
    return { id: state.id, name: state.name, tag: state.tag, members, inviteCode: state.id, lead: true, matches, plays, montages: list }
  }

  /** What an invite says of the team, besides whoever it is for. */
  const cardOf = (state: TeamState, wanted: string, name?: string): WaitingInvite => ({
    code: wanted,
    team: { name: state.name, tag: state.tag },
    members: joinedNames(state)
      .filter((member) => member !== name)
      .map((member) => ({ name: member, ...faceOf(member) })),
    record: recordOf(teamMatches(state).map((match) => match.score)),
  })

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

  const withIn = (state: TeamState, name: string): TeamState => ({ ...state, members: state.members.map((m) => (m.name === name ? { ...m, status: 'joined' } : m)) })
  const joinPlayer = (name: string) => {
    if (name !== you) {
      onPlatform.add(name)
      team = team && withIn(team, name)
    } else if (asking) {
      team = withIn(asking, you)
      asking = null
    }
  }

  /** What a code opens: a player's own invite, which still shows them their team once they are in, or the team's link. */
  const findInvite = (wanted: string) => {
    for (const state of [team, asking]) {
      const member = state?.members.find(({ name }) => inviteCode(state.id, name) === wanted)
      if (state && (member || wanted === state.id)) return { state, member }
    }
    return undefined
  }

  const inviteOf = (wanted: string): Invite | null => {
    const found = findInvite(wanted)
    if (!found) return null
    const { state, member } = found
    const name = member?.name
    const theirs = name ? teamMatches(state).flatMap(playsIn).filter((play) => play.by === name) : []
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
    const accepted = member ? member.status === 'joined' : openJoined || (ctx.isSignedIn() && joinedNames(state).includes(you))
    const blocked = accepted || !ctx.isSignedIn() ? undefined : name !== undefined && name !== you ? 'not-yours' : team ? 'in-a-team' : undefined
    return {
      ...cardOf(state, wanted, name),
      ...(name ? { name } : {}),
      plays: best,
      playCount: theirs.length,
      matches,
      accepted,
      ...(blocked ? { blocked } : {}),
    }
  }

  // ------------------------------------------------------------------ answers
  const signedIn = () => (ctx.isSignedIn() ? null : refuse('sign-in'))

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
      if (!before) throw new Refused('not-found')
      await signInDelay()
      joinPlayer(before.name)
      ctx.emit('team')
      const after = claimOf(wanted)
      if (!after) throw new Refused('not-found')
      return after
    },

    setMontagePosted(id, next) {
      const out = signedIn()
      if (out) return out
      const claim = claimOf(id.replace(/^claim-/, ''))
      const match = matchById(id.replace(/^tm-/, ''))
      const ofTeam = match && matchTeam(match)
      if (claim?.state !== 'yours' && !ofTeam?.montage) return refuse('not-found')
      const names = playersWaiting(ofTeam?.mates ?? [])
      if (next && names.length) return refuse('team-waits', { names })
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
      const match = team && teamMatches(team).find((one) => one.matchId === matchId)
      if (!team || !match) return refuse('not-found')
      const id = `mm-${matchId}`
      // One that waits for somebody is not enough: they may never come.
      if (buildTeam(team).montages.some((m) => m.waitsFor.length === 0 && m.matchIds.length === 1 && m.matchIds[0] === matchId)) return answer(undefined)
      const picked = montageOfMatch(playsIn(match), joinedNames(team))
      if (picked.length === 0) return refuse('invalid')
      montages = [
        ...montages,
        {
          id,
          title: matchTitle(match),
          matchIds: [matchId],
          refs: picked.map((play) => ({ by: play.by, playId: play.id })),
          madeAt: new Date().toISOString(),
          step: 'waiting',
        },
      ]
      ctx.emit('team')
      // In line, then being made, then there; held still, it waits in line.
      const goOn = (after: number, step: MontageState['step']) =>
        later(after * ctx.tickMs, () => {
          montages = montages.map((m) => (m.id === id ? { ...m, step } : m))
          ctx.emit('team')
        })
      if (!ctx.paused) {
        goOn(1, 'making')
        goOn(4, 'ready')
      }
      return answer(undefined)
    },

    // Nothing the pretend server makes ever fails.
    retryTeamMontage: () => signedIn() ?? refuse('not-failed'),

    setTeamMontagePosted(montageId, next) {
      const out = signedIn()
      if (out) return out
      const montage = team && buildTeam(team).montages.find((m) => m.id === montageId)
      if (!montage || montage.status.kind !== 'ready') return refuse('not-found')
      if (next && montage.waitsFor.length) return refuse('team-waits', { names: montage.waitsFor.map(({ name }) => name) })
      if (next) postedAt.set(montageId, new Date().toISOString())
      else postedAt.delete(montageId)
      ctx.emit('team')
      return answer(undefined)
    },

    leaveTeam() {
      const out = signedIn()
      if (out) return out
      if (!team) return refuse('not-found')
      team = null
      montages = montages.filter((m) => !m.id.startsWith('mm-'))
      ctx.emit('team')
      return answer(undefined)
    },

    removeMember(memberId) {
      const out = signedIn()
      if (out) return out
      if (memberId === you || !team?.members.some((member) => member.name === memberId)) return refuse('not-found')
      team = { ...team, members: team.members.filter((member) => member.name !== memberId) }
      ctx.emit('team')
      return answer(undefined)
    },

    getTeamCandidates() {
      const out = signedIn()
      if (out) return out
      const matches = ctx.library().matches
      const candidates = MATES.map((name) => ({
        id: name,
        name,
        onPlatform: onPlatform.has(name),
        together: matches.filter((match) => demoTeam(match).mates.some((mate) => mate.name === name)).length,
      }))
      const window: TeamCandidates['matches'] = SAMPLE_TEAM_MATCHES.flatMap((seed) => {
        const match = matchById(seed.id)
        if (!match) return []
        const plays: Record<string, number> = Object.fromEntries(Object.keys(seed.lines).map((name) => [name, 0]))
        seed.plays.forEach(([by]) => (plays[by] = (plays[by] ?? 0) + 1))
        return [{ matchId: match.id, won: outcomeOf(match.score) === 'win', plays }]
      })
      return answer({ you: { id: you, name: you, ...faceOf(you) }, candidates, matches: window })
    },

    makeTeam(draft) {
      const out = signedIn()
      if (out) return out
      if (team) return refuse('in-a-team')
      const name = draft.name.trim().slice(0, TEAM_NAME_MAX)
      const tag = cleanTag(draft.tag) || autoTag(name)
      const players = draft.players.filter((player) => MATES.includes(player))
      if (!name || !tag || players.length < TEAM_MIN_OTHERS) return refuse('invalid')
      const slug =
        name
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '') || 'team'
      const id = slug === SAMPLE_TEAM.id ? slug : `${slug}-${code(name)}`.slice(0, 40)
      // A new team: everyone is invited, the player is in.
      team = { id, name, tag, members: [{ name: you, status: 'joined' }, ...players.map((player) => ({ name: player, status: 'invited' as const }))] }
      ctx.emit('team')
      const invites = players.map((player) => (onPlatform.has(player) ? { name: player, sent: true } : { name: player, sent: false, code: inviteCode(id, player) }))
      return answer({ team: { name, tag }, invites })
    },

    getInvites() {
      const out = signedIn()
      if (out) return out
      return answer(asking && !team ? [cardOf(asking, inviteCode(asking.id, you), you)] : [])
    },

    getInvite(wanted) {
      return answer(inviteOf(wanted))
    },

    acceptInvite(wanted) {
      const out = signedIn()
      if (out) return out
      const invite = inviteOf(wanted)
      if (!invite) return refuse('not-found')
      if (invite.blocked) return refuse(invite.blocked)
      if (!invite.accepted) joinPlayer(you)
      ctx.emit('team')
      return answer(undefined)
    },

    declineInvite(wanted) {
      const out = signedIn()
      if (out) return out
      if (!asking || findInvite(wanted)?.member?.name !== you) return refuse('not-found')
      asking = null
      ctx.emit('team')
      return answer(undefined)
    },

    async signInToJoin(wanted) {
      const invite = inviteOf(wanted)
      if (!invite) throw new Refused('not-found')
      await signInDelay()
      if (invite.name) joinPlayer(invite.name)
      else openJoined = true
      ctx.emit('team')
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
