import type { ProviderId } from '../../../domain/types'

/** Where the sample's connections start: all linked, none, or Steam waiting for a new code. */
export type SampleConnectStart = 'linked' | 'off' | 'needs-code'

/** The codes the sample player linked with, by provider and field. Made up. */
export const SAMPLE_CODES: Readonly<Record<ProviderId, Readonly<Record<string, string>>>> = {
  steam: { history: 'AJ7K-QM4ZT-9WXB', match: 'CSGO-Rt4Wq-8nZp2-K7mXc-Lb3Vd-9hJsF' },
}

/** A code the provider no longer accepts: the newest match code went stale. Made up. */
export const SAMPLE_EXPIRED_CODES: Readonly<Record<ProviderId, { field: string; value: string }>> = {
  steam: { field: 'match', value: 'CSGO-8kL2P-vQ9xa-T3mRw-Yp7Zc-H4nBd' },
}
