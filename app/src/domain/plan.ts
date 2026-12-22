/**
 * The player's plan: Free or Premium, what it costs, and the Studio videos it gives each month.
 * Plays, stats, community, teams and automatic montages are free on every plan.
 */

export type Tier = 'free' | 'premium'
export type Billing = 'month' | 'year'

/** Money in cents, so sums stay exact. */
export interface Money {
  cents: number
  currency: 'EUR'
}

export interface Prices {
  month: Money
  year: Money
  /** The yearly price spread over twelve months. */
  yearPerMonth: Money
  /** What a year costs less than twelve months. */
  yearSaves: Money
}

export interface Receipt {
  id: string
  /** ISO date. */
  date: string
  amount: Money
}

/** One row of the plans table: what Free and Premium each give. */
export interface PlanFeature {
  id: string
  name: string
  free: string
  premium: string
}

/** The intro and outro Premium videos open and close with. */
export interface Brand {
  team: boolean
  rating: boolean
  page: boolean
  score: boolean
}

/** What the intro and outro say, filled in from the player's team, stats and page. */
export interface BrandText {
  team?: string
  /** "1.07". */
  rating?: string
  /** Their page's address as people read it: "clips.lenqj.ro/frostbyte". */
  page: string
  /** The outro's score line: "Won Inferno 13–7". */
  score?: string
}

export interface Plan {
  tier: Tier
  /** How Premium is paid; Free has none. */
  billing?: Billing
  /** Premium that ends at the next payment date instead of renewing. */
  ending: boolean
  /** Premium paid monthly that turns yearly at the next payment. */
  yearlyNext: boolean
  /** Studio videos a month on this plan. */
  videosPerMonth: number
  /** Studio videos a month on Free, for what cancelling leaves. */
  freeVideosPerMonth: number
  /** Studio videos made this month. */
  videosUsed: number
  /** ISO date when this month's videos start again. */
  nextVideos: string
  /** ISO date of the next payment, or of the end of an ending plan. */
  nextPayment?: string
  /** Last four digits of the card Premium is paid with. */
  card?: string
  prices: Prices
  features: readonly PlanFeature[]
  /** What Premium adds, one line each: "30 Studio videos a month". */
  gains: readonly string[]
  /** Free whatever the plan: "Your plays, stats, community, teams and automatic montages stay free." */
  alwaysFree: string
  receipts: readonly Receipt[]
  brand: Brand
  brandText: BrandText
}

export function videosLeft(plan: Plan): number {
  return Math.max(0, plan.videosPerMonth - plan.videosUsed)
}

/** "€4.99", "€49.99", "€0". */
export function money({ cents }: Money): string {
  const whole = cents % 100 === 0
  return `€${whole ? String(cents / 100) : (cents / 100).toFixed(2)}`
}

/** "1 January": a date that does not break across lines. */
export function dayMonth(iso: string): string {
  const date = new Date(`${iso}T12:00:00Z`)
  const month = date.toLocaleString('en-GB', { month: 'long', timeZone: 'UTC' })
  return `${date.getUTCDate()}\u00a0${month}`
}

/** "18 December 2026". */
export function longDate(iso: string): string {
  return `${dayMonth(iso)} ${new Date(`${iso}T12:00:00Z`).getUTCFullYear()}`
}
