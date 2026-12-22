import type { Billing, Brand, BrandText, Plan, Receipt } from '../../../domain/plan'
import { matchTitle } from '../../../domain/library'
import type { SampleContext } from '../context'

export const FREE_VIDEOS = 3
export const PREMIUM_VIDEOS = 30
/** When the sample month's videos start again. */
export const NEXT_VIDEOS = '2027-01-01'

const PRICES: Plan['prices'] = {
  month: { cents: 499, currency: 'EUR' },
  year: { cents: 4999, currency: 'EUR' },
  yearPerMonth: { cents: 417, currency: 'EUR' },
  yearSaves: { cents: 989, currency: 'EUR' },
}

const FEATURES: Plan['features'] = [
  { id: 'videos', name: 'Studio videos', free: `${FREE_VIDEOS} a month`, premium: `${PREMIUM_VIDEOS} a month` },
  { id: 'quality', name: 'Quality', free: '1080p at 30 fps', premium: '1440p at 60 fps' },
  { id: 'intro', name: 'Intro and outro', free: 'Lenqj', premium: 'Yours' },
  { id: 'mark', name: 'Lenqj mark', free: 'On', premium: 'Off' },
  { id: 'processing', name: 'Demo processing', free: 'Normal', premium: 'First in line' },
  { id: 'kept', name: 'Plays you haven’t posted', free: 'Kept 90 days', premium: 'Kept for good' },
]

const GAINS = [
  `${PREMIUM_VIDEOS} Studio videos a month`,
  '1440p at 60 fps',
  'Your own intro and outro',
  'No Lenqj mark',
  'Your demos go first',
  'Plays kept for good',
]

const ALWAYS_FREE = 'Your plays, stats, community, teams and automatic montages stay free.'

interface PlanState {
  tier: Plan['tier']
  billing?: Billing
  ending: boolean
  yearlyNext: boolean
  used: number
  card?: string
  nextPayment?: string
  receipts: Receipt[]
  brand: Brand
  /** Videos made this month, by what is in them: making one again is free. */
  made: Set<string>
}

export interface PlanStore {
  state: PlanState
  /** The plan as the screens see it. */
  plan(): Plan
  /**
   * Takes one of the month's videos for a new video. A video already made this month (the same
   * plays or kills) costs nothing again; with none left, a new one answers `limit`.
   */
  charge(videoKey: string): 'free' | 'charged' | 'limit'
  wasMade(videoKey: string): boolean
}

const stores = new WeakMap<SampleContext, PlanStore>()

/** ISO date `months` after `from`. */
export function addMonths(from: Date, months: number): string {
  const date = new Date(Date.UTC(from.getUTCFullYear(), from.getUTCMonth() + months, from.getUTCDate()))
  return date.toISOString().slice(0, 10)
}

/**
 * The plan of one sample adapter. Studio and the plan share it, because what a video costs is the
 * plan's: both areas get the same store for the same context.
 */
export function planStoreFor(ctx: SampleContext): PlanStore {
  const known = stores.get(ctx)
  if (known) return known

  const state: PlanState = {
    tier: 'free',
    ending: false,
    yearlyNext: false,
    // One video made earlier this month.
    used: 1,
    receipts: [],
    brand: { team: true, rating: true, page: true, score: true },
    made: new Set(),
  }

  // The server fills these from the player's team, stats and page.
  const brandText = (): BrandText => {
    const { matches } = ctx.library()
    const rated = matches.map((m) => m.stats.rating).filter((r): r is number => r !== undefined)
    const won = matches.find((m) => m.score.us > m.score.them)
    return {
      team: 'Late Round',
      rating: rated.length ? (rated.reduce((a, b) => a + b, 0) / rated.length).toFixed(2) : undefined,
      page: `${window.location.host}/${ctx.player.name}`,
      score: won ? `Won ${matchTitle(won)}` : undefined,
    }
  }

  const quota = () => (state.tier === 'premium' ? PREMIUM_VIDEOS : FREE_VIDEOS)

  const store: PlanStore = {
    state,
    plan: () => {
      const signedIn = ctx.isSignedIn()
      return {
        tier: signedIn ? state.tier : 'free',
        billing: signedIn ? state.billing : undefined,
        ending: signedIn && state.ending,
        yearlyNext: signedIn && state.yearlyNext,
        videosPerMonth: signedIn ? quota() : FREE_VIDEOS,
        freeVideosPerMonth: FREE_VIDEOS,
        videosUsed: signedIn ? state.used : 0,
        nextVideos: NEXT_VIDEOS,
        nextPayment: signedIn ? state.nextPayment : undefined,
        card: signedIn ? state.card : undefined,
        prices: PRICES,
        features: FEATURES,
        gains: GAINS,
        alwaysFree: ALWAYS_FREE,
        receipts: signedIn ? [...state.receipts] : [],
        brand: { ...state.brand },
        brandText: brandText(),
      }
    },
    charge: (videoKey) => {
      if (state.made.has(videoKey)) return 'free'
      if (state.used >= quota()) return 'limit'
      state.used += 1
      state.made.add(videoKey)
      return 'charged'
    },
    wasMade: (videoKey) => state.made.has(videoKey),
  }
  stores.set(ctx, store)
  return store
}
