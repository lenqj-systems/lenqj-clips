/**
 * How each number in Stats reads: its label, its value and its change. One entry per measure, so a
 * new measure (or a game whose demos lack one) changes this list, never the screens.
 */
import type { AimMeasure, FriendMeasure, SummaryMeasure } from '../../domain/stats'

const MINUS = '\u2212'

export interface Measure {
  label: string
  /** "1.07", "80", "49%", "512 ms". */
  format(value: number): string
  /** The change from before: "+0.08", "+4", "+3 pts", "−24 ms". */
  change(delta: number): string
  /** Reaction time: the smaller, the better. */
  lowerIsBetter?: boolean
}

const sign = (delta: number) => (delta < 0 ? MINUS : '+')
/** Whole changes count only what was gained: a change of 3.6 points reads "+3 pts". */
const whole = (delta: number) => Math.trunc(Math.abs(delta) + 1e-9)

const decimal = (label: string): Measure => ({
  label,
  format: (value) => value.toFixed(2),
  change: (delta) => `${sign(delta)}${Math.abs(delta).toFixed(2)}`,
})

const count = (label: string): Measure => ({
  label,
  format: (value) => String(Math.round(value)),
  change: (delta) => `${sign(delta)}${whole(delta)}`,
})

const percent = (label: string): Measure => ({
  label,
  format: (value) => `${Math.round(value)}%`,
  change: (delta) => `${sign(delta)}${whole(delta)} ${whole(delta) === 1 ? 'pt' : 'pts'}`,
})

const milliseconds = (label: string): Measure => ({
  label,
  format: (value) => `${Math.round(value)} ms`,
  change: (delta) => `${sign(delta)}${whole(delta)} ms`,
  lowerIsBetter: true,
})

const degrees = (label: string): Measure => ({
  label,
  format: (value) => `${value.toFixed(1)}°`,
  change: (delta) => `${sign(delta)}${Math.abs(delta).toFixed(1)}°`,
  lowerIsBetter: true,
})

/** The overview's headline numbers, in the order they show. */
export const SUMMARY_MEASURES: readonly (readonly [SummaryMeasure, Measure])[] = [
  ['rating', decimal('Rating')],
  ['kd', decimal('K/D')],
  ['adr', count('ADR')],
  ['headshots', percent('Headshots')],
  ['winRate', percent('Win rate')],
  ['matches', count('Matches')],
]

export const AIM_MEASURES: Readonly<Record<AimMeasure, Measure>> = {
  reaction: milliseconds('Reaction time'),
  placement: degrees('Crosshair placement'),
  firstBullet: percent('First bullet'),
  spray: percent('Spray accuracy'),
  strafing: percent('Counter-strafing'),
}

/** Friends compared, in the order of the chips. */
export const FRIEND_MEASURES: readonly (readonly [FriendMeasure, Measure])[] = [
  ['rating', decimal('Rating')],
  ['kd', decimal('K/D')],
  ['adr', count('ADR')],
  ['headshots', percent('Headshots')],
  ['winRate', percent('Win rate')],
  ['reaction', milliseconds('Reaction')],
]

/** A measure of one match that the progress chart can follow, and the chart's scale for it. */
export interface ProgressMeasure extends Measure {
  id: 'rating' | 'kd' | 'adr' | 'headshots'
  read(stats: { kills: number; deaths: number; adr?: number; headshotKills?: number; rating?: number }): number | undefined
  /** The plot runs from `lo` to `hi`, with lines at `grid`; values past the ends sit on them. */
  lo: number
  hi: number
  grid: readonly number[]
  /** The dashed line, where the measure has a natural middle: "1.00 average". */
  reference?: { value: number; label: string }
}

export const PROGRESS_MEASURES: readonly ProgressMeasure[] = [
  { id: 'rating', ...decimal('Rating'), read: (s) => s.rating, lo: 0.5, hi: 1.75, grid: [0.5, 1, 1.5], reference: { value: 1, label: '1.00 average' } },
  { id: 'kd', ...decimal('K/D'), read: (s) => s.kills / Math.max(1, s.deaths), lo: 0.5, hi: 2.5, grid: [1, 1.5, 2], reference: { value: 1, label: '1.00 even' } },
  { id: 'adr', ...count('ADR'), read: (s) => s.adr, lo: 50, hi: 110, grid: [60, 80, 100] },
  {
    id: 'headshots',
    ...percent('Headshots'),
    read: (s) => (s.headshotKills === undefined || s.kills === 0 ? undefined : (s.headshotKills / s.kills) * 100),
    lo: 30,
    hi: 65,
    grid: [40, 50, 60],
  },
]
