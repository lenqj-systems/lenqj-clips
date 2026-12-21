import type { Billing, Brand, Plan } from '../../domain/plan'
import type { DownloadResult } from '../../domain/types'

/** The player's plan: Premium, its payments and receipts, the intro and outro. Told on the 'plan' topic. */
export interface PlanData {
  /** The plan and its prices. Signed out, the Free plan with nothing used. */
  getPlan(): Promise<Plan>
  /** Opens the payment page and answers once Premium is paid. */
  checkout(billing: Billing): Promise<void>
  /** Opens the payment page for a new card and answers when the player is back. */
  changeCard(): Promise<void>
  /** Monthly Premium turns yearly at the next payment, or stays monthly. */
  setYearlyNext(yearly: boolean): Promise<void>
  /** Premium ends at the next payment date, or renews again. */
  setEnding(ending: boolean): Promise<void>
  setBrand(brand: Brand): Promise<void>
  requestReceipt(receiptId: string): Promise<DownloadResult>
}
