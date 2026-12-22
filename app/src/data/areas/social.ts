import type { Challenge, ClipThread, Comment, CreatorPage, PublicProfile, SearchResults, WeekTop } from '../../domain/social'

/**
 * Community: the community beyond the feed: the week's top, challenges, +rep and comments, creators' pages and players' public pages.
 * Screens reach it as `adapter.social`; changes are announced under the 'social' topic.
 */
export interface SocialData {
  /** Everything posted this week, ranked by +rep, and last week's winners. */
  getWeek(): Promise<WeekTop>

  /** The challenge running now, with the player's plays that fit and their entry. */
  getChallenge(): Promise<Challenge>
  /** Enters one of the player's plays that fit. Entering posts it; entering again swaps the play. Signed in only. */
  enterChallenge(challengeId: string, playId: string): Promise<void>

  /** A clip with its +rep and comments, or undefined when there is no such clip. */
  getClip(clipId: string): Promise<ClipThread | undefined>
  /** Gives the player's +rep to a clip, or takes it back. Signed in only, and never on their own clip. */
  setRep(clipId: string, given: boolean): Promise<void>
  /** Posts a comment under a clip and answers with it. Signed in only. */
  addComment(clipId: string, text: string): Promise<Comment>

  /** A creator's public page, or undefined when there is no such creator. */
  getCreator(creatorId: string): Promise<CreatorPage | undefined>
  /**
   * A player's public page at their handle, or undefined when no player has it. Stats and trust come only
   * as the player chose on /settings/sharing, except to the player themselves.
   */
  getProfile(handle: string): Promise<PublicProfile | undefined>

  /** Clips and people whose name, title or map holds the words. */
  search(query: string): Promise<SearchResults>
}
