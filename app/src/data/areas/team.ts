import type { Invite, MadeTeam, Team, TeamCandidates, TeamDraft, WaitingInvite } from '../../domain/team'
import type { ProviderId } from '../../domain/types'

/**
 * Teams: players who are together in match after match. Everything here changes under the 'team' topic.
 * A server answers an invite without a session: the code in the link is the key.
 */
export interface TeamData {
  /** The player's team, or null before they make or join one. */
  getTeam(): Promise<Team | null>
  /** Starts the montage of one team match; it is ready a little later. */
  makeMatchMontage(matchId: string): Promise<void>
  /** Has another go at a montage that failed. */
  retryTeamMontage(montageId: string): Promise<void>
  setTeamMontagePosted(montageId: string, posted: boolean): Promise<void>
  /** The player goes, and what they made goes with them. The team ends with its last player. */
  leaveTeam(): Promise<void>
  /** Takes a player out of the team, or an invite back. */
  removeMember(memberId: string): Promise<void>

  /** Everyone the player has played with, for making a team. */
  getTeamCandidates(): Promise<TeamCandidates>
  /** Makes the team: invites go to players on the platform, the others get a link. */
  makeTeam(draft: TeamDraft): Promise<MadeTeam>

  /** The teams that asked the player in, while they have none. */
  getInvites(): Promise<readonly WaitingInvite[]>
  /** A team's invite. Null when the code means nothing. */
  getInvite(code: string): Promise<Invite | null>
  /** The signed-in player joins the team. */
  acceptInvite(code: string): Promise<void>
  declineInvite(code: string): Promise<void>
  /** A visitor signs in from an invite, and joins with the account they used. */
  signInToJoin(code: string, provider: ProviderId): Promise<void>
}
