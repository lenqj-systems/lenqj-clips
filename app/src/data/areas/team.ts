import type { Invite, MadeTeam, Team, TeamCandidates, TeamDraft } from '../../domain/team'
import type { ProviderId } from '../../domain/types'

/**
 * Teams: players who are together in match after match. Everything here changes under the 'team' topic.
 * A server answers an invite without a session: the code in the link is the key.
 */
export interface TeamData {
  /** The player's team, or null before they make or join one. */
  getTeam(): Promise<Team | null>
  /** Starts cutting the montage of one team match; it is ready a little later. */
  makeMatchMontage(matchId: string): Promise<void>
  setTeamMontagePosted(montageId: string, posted: boolean): Promise<void>

  /** Everyone the player has played with, for making a team. */
  getTeamCandidates(): Promise<TeamCandidates>
  /** Makes the team: invites go to players on the platform, the others get a link. */
  makeTeam(draft: TeamDraft): Promise<MadeTeam>

  /** A team's invite. Null when the code means nothing. */
  getInvite(code: string): Promise<Invite | null>
  /** The player signs in and joins the team. */
  acceptInvite(code: string, provider: ProviderId): Promise<Invite>
}
