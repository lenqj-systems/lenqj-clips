import type { PlanData } from '../../areas/plan'
import type { SampleContext } from '../context'
import { addMonths, planStoreFor } from './planStore'

/** The sample plan: Free with one video made this month, until the player gets Premium. */
export function createSamplePlan(ctx: SampleContext): PlanData {
  const store = planStoreFor(ctx)
  const { state } = store
  const changed = () => ctx.emit('plan')
  // The payment page is someone else's; the sample waits one step for it.
  const away = () => new Promise<void>((resolve) => setTimeout(resolve, ctx.paused ? 0 : ctx.tickMs))

  return {
    getPlan: () => Promise.resolve(store.plan()),
    checkout: async (billing) => {
      if (!ctx.isSignedIn()) throw new Error('Sign in to get Premium.')
      await away()
      const now = new Date()
      const today = now.toISOString().slice(0, 10)
      const amount = billing === 'year' ? store.plan().prices.year : store.plan().prices.month
      state.tier = 'premium'
      state.billing = billing
      state.ending = false
      state.yearlyNext = false
      state.card = '4242'
      state.nextPayment = addMonths(now, billing === 'year' ? 12 : 1)
      state.receipts.unshift({ id: `r${state.receipts.length + 1}`, date: today, amount })
      changed()
    },
    changeCard: async () => {
      await away()
      changed()
    },
    setYearlyNext: (yearly) => {
      state.yearlyNext = yearly && state.billing === 'month'
      changed()
      return Promise.resolve()
    },
    setEnding: (ending) => {
      state.ending = ending && state.tier === 'premium'
      if (state.ending) state.yearlyNext = false
      changed()
      return Promise.resolve()
    },
    setBrand: (brand) => {
      state.brand = { ...brand }
      changed()
      return Promise.resolve()
    },
    requestReceipt: () => Promise.resolve({ kind: 'sample' }),
  }
}
