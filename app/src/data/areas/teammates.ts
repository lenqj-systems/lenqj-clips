import type { Claim, MatchTeam } from '../../domain/teammates'
import type { ProviderId } from '../../domain/types'

/**
 * Teammates' plays: a demo holds the player's whole side, so the server cuts everyone's plays and keeps each
 * one's private until they post them. Everything here changes under the 'team' topic.
 */
export interface TeammatesData {
  /** The other players of one of the player's demos, and the team montage. Null when there is nobody to show. */
  getMatchTeam(matchId: string): Promise<MatchTeam | null>
  /** A teammate's link to their plays. Null when the code means nothing. The code is the key: nobody has to be signed in. */
  getClaim(code: string): Promise<Claim | null>
  /** The teammate signs in with the account in the demo: the plays become theirs. */
  acceptClaim(code: string, provider: ProviderId): Promise<Claim>
  /** Makes a montage public or private again: the team's, once everyone in it has their plays, or a teammate's own. */
  setMontagePosted(id: string, posted: boolean): Promise<void>
}
