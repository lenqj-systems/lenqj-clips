import type { Creator, DownloadTarget, Picture, VideoFiles } from './types'

/** A site the player's videos can go to on their own: 'youtube', 'tiktok'. */
export type PlatformId = string

/** What the player can show on their page beside the plays they posted. */
export type PageShows = 'stats' | 'trust'

/** The player's page and what it shows. */
export interface PageSettings {
  /** What it shows beside the posted plays. */
  showStats: boolean
  showTrust: boolean
  followers: number
  /** Posted plays and montages: what is on the page now. */
  plays: number
  montages: number
}

export type PlatformStatus = 'off' | 'signing-in' | 'linked'

/** A platform the player linked, or can link, for posting. */
export interface PlatformLink {
  platform: PlatformId
  status: PlatformStatus
  /** The account's name there, once linked. */
  account?: string
  /** What goes there on its own once linked, by the automatic post's id (destinations' `auto`). */
  auto: Readonly<Record<string, boolean>>
}

export type PostStatus = { kind: 'posting'; progress: number } | { kind: 'live' } | { kind: 'failed' }

/** A video on its way to, or on, another platform. */
export interface Post {
  id: string
  platform: PlatformId
  target: DownloadTarget
  title: string
  picture: Picture
  /** ISO time it was sent. */
  sentAt: string
  status: PostStatus
}

export interface SharingSettings {
  page: PageSettings
  platforms: readonly PlatformLink[]
  /** Newest first. */
  posts: readonly Post[]
}

/** Where one video stands: public or private, and on each platform (the Post to rows of the share panel). */
export interface VideoShare {
  target: DownloadTarget
  /** Whether it is public: posted to the community, and open to anyone with its link. */
  posted: boolean
  platforms: readonly { platform: PlatformId; status: PlatformStatus; account?: string; post?: PostStatus }[]
}

export interface VideoComment {
  id: string
  author: { name: string; avatar?: Picture }
  /** ISO time it was written. */
  writtenAt: string
  text: string
}

/** A video anyone with its link can watch. */
export interface PublicVideo {
  /** The play's or montage's id: the end of its link. */
  id: string
  kind: DownloadTarget['kind']
  title: string
  /** The lower third's line: "Inferno, round 17 · AK-47 · 5 kills". */
  meta: string
  picture: Picture
  video?: VideoFiles
  durationSec: number
  views: number
  rep: number
  /** Whether the signed-in player gave it their +rep. */
  repGiven: boolean
  /** ISO time it went public. */
  postedAt: string
  owner: Creator
  comments: readonly VideoComment[]
}

export type PublicVideoCard = Pick<PublicVideo, 'id' | 'kind' | 'title' | 'picture' | 'durationSec' | 'views' | 'postedAt'>

export interface PublicVideoPage {
  video: PublicVideo
  /** The owner's other public plays, most watched first. */
  more: readonly PublicVideoCard[]
  /** True when the signed-in player owns it. */
  mine: boolean
}
