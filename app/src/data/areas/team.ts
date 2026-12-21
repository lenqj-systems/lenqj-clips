import type { Claim, Invite, MadeTeam, MatchTeam, Team, TeamCandidates, TeamDraft } from '../../domain/team'
import type { ProviderId } from '../../domain/types'

/**
 * Teams and teammates' plays. Everything here changes under the 'team' topic.
 *
 * A server answers the claim and invite pages without a session: the code in the link is the key.
 * Signing in on those pages checks that the account is the one in the demo before anything moves.
 */
export interface TeamData {
  /** The other four players of one of the player's demos, and the team montage. Null when the demo has none. */
  getMatchTeam(matchId: string): Promise<MatchTeam | null>
  setDemoMontagePosted(montageId: string, posted: boolean): Promise<void>

  /** The player's team, or null before they make or join one. */
  getTeam(): Promise<Team | null>
  /** Starts cutting the montage of one team match; it is ready a little later. */
  makeMatchMontage(matchId: string): Promise<void>
  setTeamMontagePosted(montageId: string, posted: boolean): Promise<void>

  /** Everyone the player has played with, for making a team. */
  getTeamCandidates(): Promise<TeamCandidates>
  /** Makes the team: invites go to players on the platform, the others get a link. */
  makeTeam(draft: TeamDraft): Promise<MadeTeam>

  /** A teammate's link to their plays. Null when the code means nothing. */
  getClaim(code: string): Promise<Claim | null>
  /** The teammate signs in with the account in the demo: the plays become theirs. */
  acceptClaim(code: string, provider: ProviderId): Promise<Claim>
  setClaimMontagePosted(code: string, posted: boolean): Promise<void>

  /** A team's invite. Null when the code means nothing. */
  getInvite(code: string): Promise<Invite | null>
  /** The player signs in and joins the team. */
  acceptInvite(code: string, provider: ProviderId): Promise<Invite>
}
