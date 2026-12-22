import type { PlatformId, PlatformStatus } from '../../../domain/sharing'

/** The sites the sample player posts to: YouTube linked, the others not yet. */
export const SAMPLE_PLATFORMS: readonly { platform: PlatformId; status: PlatformStatus; auto: Readonly<Record<string, boolean>> }[] = [
  { platform: 'youtube', status: 'linked', auto: { best: false, montage: true } },
  { platform: 'tiktok', status: 'off', auto: { best: true, montage: false } },
  { platform: 'instagram', status: 'off', auto: { best: true, montage: false } },
]

/** What went to the other sites: the montages of the three newest demos, the oldest of them stuck. */
export const SAMPLE_POSTS: readonly { platform: PlatformId; montageOf: string; sentMinutesAgo: number; failed?: boolean }[] = [
  { platform: 'youtube', montageOf: 'vtg', sentMinutesAgo: 2_880 },
  { platform: 'youtube', montageOf: 'mrg', sentMinutesAgo: 5_760 },
  { platform: 'youtube', montageOf: 'anb', sentMinutesAgo: 8_640, failed: true },
]

export const SAMPLE_PAGE = { showStats: true, showTrust: false }
