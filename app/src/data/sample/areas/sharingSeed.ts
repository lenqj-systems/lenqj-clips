import type { PlatformId, PlatformStatus } from '../../../domain/sharing'

/** A video of the sample player that anyone with its link can watch. Every number and name is made up. */
export interface SeedPublicVideo {
  /** A play's id, or a montage's ("mt-" and the match). */
  id: string
  views: number
  rep: number
  postedMinutesAgo: number
  comments: readonly { by: string; minutesAgo: number; text: string }[]
}

export const SAMPLE_PUBLIC_VIDEOS: readonly SeedPublicVideo[] = [
  {
    id: 'p6',
    views: 48_000,
    rep: 6_200,
    postedMinutesAgo: 2_880,
    comments: [
      { by: 'kapa', minutesAgo: 40, text: 'clean. nothing else to say' },
      { by: 'sarm4', minutesAgo: 60, text: 'sound on for this one' },
    ],
  },
  {
    id: 'm2',
    views: 31_000,
    rep: 3_900,
    postedMinutesAgo: 5_760,
    comments: [
      { by: 'vortex', minutesAgo: 180, text: 'smooth' },
      { by: 'h3x', minutesAgo: 300, text: 'how did you hear the last one' },
    ],
  },
  {
    id: 'a1',
    views: 26_000,
    rep: 3_100,
    postedMinutesAgo: 8_640,
    comments: [
      { by: 'tek', minutesAgo: 2, text: 'they never saw it coming' },
      { by: 'zyr0', minutesAgo: 40, text: 'sound on for this one' },
      { by: 'vortex', minutesAgo: 180, text: 'the jump spot is filthy' },
    ],
  },
  {
    id: 'p4',
    views: 21_000,
    rep: 2_400,
    postedMinutesAgo: 2_880,
    comments: [
      { by: 'b0b', minutesAgo: 14, text: 'sound on for this one' },
      { by: 'd4n', minutesAgo: 60, text: 'never in danger' },
      { by: 'mihu', minutesAgo: 540, text: 'they never saw it coming' },
      { by: 'zyr0', minutesAgo: 1_440, text: 'that spray transfer' },
    ],
  },
  {
    id: 'm1',
    views: 12_000,
    rep: 1_100,
    postedMinutesAgo: 5_760,
    comments: [
      { by: 'kapa', minutesAgo: 14, text: 'the flick at the end is unreal' },
      { by: 'nyx', minutesAgo: 40, text: 'clean. nothing else to say' },
      { by: 'd4n', minutesAgo: 1_440, text: 'this one deserves the top' },
    ],
  },
  {
    id: 'o1',
    views: 9_400,
    rep: 870,
    postedMinutesAgo: 10_080,
    comments: [
      { by: 'zyr0', minutesAgo: 2, text: 'this is why I stopped peeking there' },
      { by: 'd4n', minutesAgo: 14, text: 'they never saw it coming' },
      { by: 'nyx', minutesAgo: 540, text: 'no utility and still that calm' },
      { by: 'vortex', minutesAgo: 1_440, text: 'the flick at the end is unreal' },
    ],
  },
  {
    id: 'mt-vtg',
    views: 18_000,
    rep: 2_200,
    postedMinutesAgo: 2_880,
    comments: [
      { by: 'ashfall', minutesAgo: 14, text: 'never in danger' },
      { by: 'm0rph', minutesAgo: 60, text: 'they never saw it coming' },
    ],
  },
  {
    id: 'mt-mrg',
    views: 7_900,
    rep: 640,
    postedMinutesAgo: 5_760,
    comments: [
      { by: 'd4n', minutesAgo: 14, text: 'the walk before the peek' },
      { by: 'ashfall', minutesAgo: 540, text: 'the flick at the end is unreal' },
    ],
  },
]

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
