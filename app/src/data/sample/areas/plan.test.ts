import { afterEach, describe, expect, it } from 'vitest'
import { dayMonth, longDate, money, videosLeft } from '../../../domain/plan'
import { createSampleAdapter, type SampleAdapter } from '../sampleAdapter'

let adapter: SampleAdapter | undefined
const open = (signedIn = true) => {
  adapter = createSampleAdapter({ paused: true, storage: null, signedIn })
  return adapter
}
afterEach(() => adapter?.dispose())

describe('sample plan', () => {
  it('starts on Free with one of three videos made, and shows a visitor the Free plan', async () => {
    const plan = await open().plan.getPlan()
    expect(plan).toMatchObject({ tier: 'free', videosPerMonth: 3, videosUsed: 1, freeVideosPerMonth: 3, ending: false })
    expect(videosLeft(plan)).toBe(2)
    expect(plan.features.map((f) => f.name)).toEqual(['Studio videos', 'Quality', 'Intro and outro', 'Lenqj mark', 'Demo processing', 'Plays you haven’t posted'])
    expect(plan.brandText.page).toBe(`${window.location.host}/frostbyte`)
    adapter?.dispose()

    const visitor = await open(false).plan.getPlan()
    expect(visitor).toMatchObject({ tier: 'free', videosUsed: 0, receipts: [] })
    await expect(adapter!.plan.checkout('month')).rejects.toThrow()
  })

  it('gets Premium, switches to yearly, ends and keeps it', async () => {
    const { plan } = open()
    await plan.checkout('month')
    let now = await plan.getPlan()
    expect(now).toMatchObject({ tier: 'premium', billing: 'month', videosPerMonth: 30, videosUsed: 1, card: '4242' })
    expect(now.receipts).toHaveLength(1)
    expect(money(now.receipts[0]!.amount)).toBe('€4.99')

    await plan.setYearlyNext(true)
    expect((await plan.getPlan()).yearlyNext).toBe(true)
    await plan.setEnding(true)
    now = await plan.getPlan()
    expect(now).toMatchObject({ ending: true, yearlyNext: false })
    await plan.setEnding(false)
    expect((await plan.getPlan()).ending).toBe(false)
  })

  it('does not turn yearly Premium yearly again, nor end Free', async () => {
    const { plan } = open()
    await plan.setEnding(true)
    expect((await plan.getPlan()).ending).toBe(false)
    await plan.checkout('year')
    await plan.setYearlyNext(true)
    const now = await plan.getPlan()
    expect(now).toMatchObject({ billing: 'year', yearlyNext: false })
    expect(money(now.receipts[0]!.amount)).toBe('€49.99')
  })

  it('keeps the intro and outro switches', async () => {
    const { plan } = open()
    await plan.setBrand({ team: false, rating: true, page: true, score: false })
    expect((await plan.getPlan()).brand).toEqual({ team: false, rating: true, page: true, score: false })
  })
})

describe('plan formats', () => {
  it('writes money and dates the way the screens show them', () => {
    expect(money({ cents: 499, currency: 'EUR' })).toBe('€4.99')
    expect(money({ cents: 0, currency: 'EUR' })).toBe('€0')
    expect(dayMonth('2027-01-01')).toBe('1\u00a0January')
    expect(longDate('2026-12-18')).toBe('18\u00a0December 2026')
  })
})
