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
export type { Claim, DemoTeamMontage, MatchMate, MatchTeam, TeamPlay, TeamStep } from '../../app/src/domain/teammates.ts'
export type { MontageStatus, OwnMontage } from '../../app/src/domain/studio.ts'
export type { MatchStatsDetail, RoundRecord, ScoreboardRow, StatsOverview, WeaponKills } from '../../app/src/domain/stats.ts'
export type { RefusalCode, WireLibrary, WireMatch, WireRefusal, WireSwitch } from '../../app/src/data/http/wire.ts'
export { count, duration, known } from '../../app/src/domain/format.ts'
export { recentChange, summarize, won } from '../../app/src/domain/stats.ts'
export { LONGEST_MONTAGE_NAME, MONTAGE_PLAYS, montageLength, montageName } from '../../app/src/domain/studio.ts'
export { playersWaiting } from '../../app/src/domain/teammates.ts'
