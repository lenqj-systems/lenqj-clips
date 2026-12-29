/**
 * The areas of the site the server answers for, one builder each. A new area is one more builder and
 * its line in httpAdapter.ts; until the server has it, `notYet` stands in its place.
 */
import { mapPicture } from '../../domain/library'
import type { PageSettings, PublicVideoPage } from '../../domain/sharing'
import type { ClipThread, Comment, CreatorPage, PublicProfile, SearchResults, WeekTop } from '../../domain/social'
import type { MatchStatsDetail, StatsOverview } from '../../domain/stats'
import type { OwnMontage } from '../../domain/studio'
import type { Invite, MadeTeam, TeamCandidates, WaitingInvite } from '../../domain/team'
import type { Claim, MatchTeam } from '../../domain/teammates'
import type { Match, Picture, ProviderId } from '../../domain/types'
import type { Topic } from '../adapter'
import type { SharingData } from '../areas/sharing'
import type { SocialData } from '../areas/social'
import type { StatsData } from '../areas/stats'
import type { StudioData } from '../areas/studio'
import type { TeamData } from '../areas/team'
import type { TeammatesData } from '../areas/teammates'
import { Refused } from '../refused'
import type { Client } from './client'
import { joining } from './joining'
import { KeptMix } from './keptMix'
import type { WireSwitch, WireTeam } from './wire'

/** What every area works with: the way to ask, and the way to tell the screens that something changed. */
export interface Line {
  client: Client
  tell: (...topics: Topic[]) => void
  /** The same for what only this browser knows: no word of it comes from the server, so there is nothing to wait for. */
  tellNow: (...topics: Topic[]) => void
  /** Turns one of the player's switches on or off, then has these topics load again. */
  turn: (path: string, on: boolean, ...topics: Topic[]) => Promise<void>
  /** Whose page this is. Asked without anyone signed in, it says so the way the server would. */
  playerId: () => string
}

/** One part of an address: ids come from links people can type. */
export const part = (id: string) => encodeURIComponent(id)

/** The provider's own page signs the player in and opens the site again at `returnTo`: the answer is the page that opens. */
export function leaveToSignIn(provider: ProviderId, returnTo: string): Promise<never> {
  window.location.assign(`/auth/${part(provider)}?next=${encodeURIComponent(returnTo)}`)
  return new Promise(() => {})
}

/** A match without plays has no frame of its own: its map stands in. */
export function withPicture<M extends Pick<Match, 'gameId' | 'mapId'> & { picture?: Picture }>(match: M): M & { picture: Picture } {
  return { ...match, picture: match.picture ?? mapPicture(match.gameId, match.mapId) }
}

const refuse = (what: string) => () => Promise.reject(new Error(`The server does not have this yet: ${what}.`))

/**
 * An area the server does not have, or has only `has` of. The rest of its pages are not in this build
 * (config/site.ts), so nothing should ask for what is missing.
 */
export function notYet<Area extends object>(area: string, has: Partial<Area> = {}): Area {
  return new Proxy(has, {
    get: (known, method) => Reflect.get(known, method) as unknown ?? refuse(`${area}.${String(method)}`),
  }) as Area
}

export function statsArea({ client }: Line): StatsData {
  return {
    getOverview: (gameId) => client.find<StatsOverview>(`/api/stats/overview/${part(gameId)}`),
    getMatchStats: (matchId) => client.find<MatchStatsDetail>(`/api/stats/matches/${part(matchId)}`),
    getPositions: refuse('positions'),
    getAim: refuse('aim'),
    getFriends: refuse('friends'),
  }
}

export function teammatesArea({ client, turn }: Line): TeammatesData {
  return {
    getMatchTeam: async (matchId) => (await client.find<MatchTeam>(`/api/team/matches/${part(matchId)}`)) ?? null,
    getClaim: async (code) => (await client.find<Claim>(`/api/claims/${part(code)}`)) ?? null,
    // Who the plays are for, the server knows from the account: signing in is all there is to it.
    acceptClaim: (code, provider) => leaveToSignIn(provider, `/claim/${part(code)}`),
    setMontagePosted: (id, posted) => turn(`/api/videos/${part(id)}/post`, posted, 'team', 'library', 'community', 'sharing', 'social'),
  }
}

export function teamArea({ client, tell, turn, playerId }: Line): TeamData {
  const inviteAt = (code: string) => `/api/invites/${part(code)}`
  const invite = async (code: string) => (await client.find<Invite>(inviteAt(code))) ?? null
  const accept = async (code: string) => {
    await client.ask(`${inviteAt(code)}/accept`, { method: 'POST' })
    tell('team')
  }

  return {
    async getTeam() {
      playerId()
      const team = await client.get<WireTeam | null>('/api/team')
      return team && { ...team, matches: team.matches.map(withPicture) }
    },
    async makeMatchMontage(matchId) {
      await client.ask('/api/team/montages', { method: 'POST', body: { matchId } })
      tell('team')
    },
    async retryTeamMontage(id) {
      await client.ask(`/api/team/montages/${part(id)}/retry`, { method: 'POST' })
      tell('team')
    },
    setTeamMontagePosted: (id, posted) => turn(`/api/videos/${part(id)}/post`, posted, 'team', 'library', 'community', 'sharing', 'social'),
    async leaveTeam() {
      await client.ask('/api/team/leave', { method: 'POST' })
      // The montages they made for the team are theirs alone from here on.
      tell('team', 'studio')
    },
    async removeMember(id) {
      await client.ask(`/api/team/members/${part(id)}`, { method: 'DELETE' })
      tell('team')
    },

    async getTeamCandidates() {
      playerId()
      return client.get<TeamCandidates>('/api/team/candidates')
    },
    async makeTeam(draft) {
      const made = await client.ask<MadeTeam>('/api/team', { method: 'POST', body: draft })
      tell('team')
      return made
    },

    async getInvites() {
      playerId()
      return client.get<readonly WaitingInvite[]>('/api/team/invites')
    },
    async getInvite(code) {
      const found = await invite(code)
      if (!found || !joining.saidYes(code) || found.accepted || found.blocked) return found
      try {
        await accept(code)
      } catch (error) {
        // They turned back at the sign-in, or somebody else was quicker: the invite says how it stands.
        if (!(error instanceof Refused)) throw error
      }
      return invite(code)
    },
    acceptInvite: accept,
    async declineInvite(code) {
      await client.ask(`${inviteAt(code)}/decline`, { method: 'POST' })
      tell('team')
    },
    signInToJoin(code, provider) {
      joining.sayYes(code)
      return leaveToSignIn(provider, `/team/join/${part(code)}`)
    },
  }
}

export function studioArea({ client, tell, tellNow, playerId }: Line): StudioData {
  const montages = '/api/studio/montages'
  const kept = new KeptMix()
  return notYet<StudioData>('studio', {
    async getMontages() {
      playerId()
      return client.get<readonly OwnMontage[]>(montages)
    },
    async makeMontage(playIds, title) {
      const montage = await client.ask<OwnMontage>(montages, { method: 'POST', body: { playIds, title } })
      tell('studio')
      return montage
    },
    async retryMontage(id) {
      await client.ask(`${montages}/${part(id)}/retry`, { method: 'POST' })
      tell('studio')
    },
    async removeMontage(id) {
      await client.ask(`${montages}/${part(id)}`, { method: 'DELETE' })
      tell('studio', 'community', 'sharing', 'social')
    },

    // Edits and music wait for tracks we may use.
    getEdits: () => Promise.resolve([]),
    getDrafts: async () => ({ mix: kept.read(playerId()), cuts: {}, music: [] }),
    async setMix(mix) {
      kept.write(playerId(), mix)
      tellNow('drafts')
    },
  })
}

export function sharingArea({ client, tell, turn }: Line): SharingData {
  return {
    // No other sites to post to yet, so nothing was posted there.
    getSettings: async () => ({ page: await client.get<PageSettings>('/api/settings/page'), platforms: [], posts: [] }),
    async setPageShows(what, shown) {
      if (what !== 'stats') return refuse('trust')()
      await client.ask('/api/settings/page', { method: 'PUT', body: { showStats: shown } })
      tell('sharing', 'social')
    },
    linkPlatform: refuse('linking a site'),
    unlinkPlatform: refuse('unlinking a site'),
    setAutoPost: refuse('automatic posts'),
    retryPost: refuse('posts on other sites'),
    postTo: refuse('posts on other sites'),

    async getShare(target) {
      const { on } = await client.get<WireSwitch>(`/api/videos/${part(target.id)}/post`)
      return { target, posted: on, platforms: [] }
    },
    publish: ({ id }) => turn(`/api/videos/${part(id)}/post`, true, 'library', 'studio', 'community', 'sharing', 'social'),
    unpublish: ({ id }) => turn(`/api/videos/${part(id)}/post`, false, 'library', 'studio', 'community', 'sharing', 'social'),
    requestStory: refuse('stories'),

    getPublicVideo: (id) => client.find<PublicVideoPage>(`/api/videos/${part(id)}`),
  }
}

export function socialArea({ client, tell, turn }: Line): SocialData {
  return {
    getWeek: () => client.get<WeekTop>('/api/top'),
    getChallenge: refuse('the challenge'),
    enterChallenge: refuse('the challenge'),

    getClip: (id) => client.find<ClipThread>(`/api/clips/${part(id)}`),
    setRep: (id, given) => turn(`/api/videos/${part(id)}/rep`, given, 'sharing', 'community', 'social'),
    async addComment(id, text) {
      const comment = await client.ask<Comment>(`/api/videos/${part(id)}/comments`, { method: 'POST', body: { text } })
      tell('social', 'sharing')
      return comment
    },

    getCreator: (id) => client.find<CreatorPage>(`/api/creators/${part(id)}`),
    getProfile: (handle) => client.find<PublicProfile>(`/api/profiles/${part(handle)}`),
    search: (query) => client.get<SearchResults>(`/api/search?q=${encodeURIComponent(query)}`),
  }
}
