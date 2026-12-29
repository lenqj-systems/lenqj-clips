/**
 * What the site and the server agree on. The site's own types are the contract, so an answer that no
 * longer fits a screen fails the type check here instead of breaking the page. This is the only file
 * that reaches into ../app.
 */
export type {
  Clip,
  CommunityFeed,
  Creator,
  Demo,
  DemoStatus,
  FormatId,
  GameId,
  Library,
  MapId,
  Match,
  MatchStats,
  Montage,
  Picture,
  Play,
  PlayKindId,
  Player,
  PublicMatch,
  Score,
  Session,
  Showcase,
  SourceId,
  TrendingPeriod,
  VideoFiles,
} from '../../app/src/domain/types.ts'
export type { PageSettings, PublicVideo, PublicVideoCard, PublicVideoPage, SharingSettings, VideoShare } from '../../app/src/domain/sharing.ts'
export type { ClipThread, Comment, CreatorPage, ProfileStats, PublicProfile, SearchResults, WeekTop } from '../../app/src/domain/social.ts'
export type { Claim, DemoTeamMontage, MatchFacts, MatchMate, MatchTeam, TeamPlay, TeamStep } from '../../app/src/domain/teammates.ts'
export type { MontageStatus, OwnMontage } from '../../app/src/domain/studio.ts'
export type {
  Buy,
  Invite,
  MadeTeam,
  RoundFact,
  ScoreLine,
  TeamCandidates,
  TeamDraft,
  TeamLine,
  TeamMember,
  TeamMontage,
  WaitingInvite,
} from '../../app/src/domain/team.ts'
export type { MatchStatsDetail, RoundRecord, ScoreboardRow, StatsOverview, WeaponKills } from '../../app/src/domain/stats.ts'
export type { RefusalCode, WireLibrary, WireMatch, WireRefusal, WireSwitch, WireTeam, WireTeamMatch } from '../../app/src/data/http/wire.ts'
export { count, duration, known } from '../../app/src/domain/format.ts'
export { recentChange, summarize, won } from '../../app/src/domain/stats.ts'
export { LONGEST_MONTAGE_NAME, MONTAGE_PLAYS, montageLength, montageName } from '../../app/src/domain/studio.ts'
export { autoTag, cleanTag, montageOfMatch, TAG_MAX, TEAM_DAYS, TEAM_MATCH_PLAYERS, TEAM_MAX, TEAM_MIN_OTHERS, TEAM_NAME_MAX } from '../../app/src/domain/team.ts'
export { recordOf } from '../../app/src/domain/outcome.ts'
export { names, playersWaiting } from '../../app/src/domain/teammates.ts'
