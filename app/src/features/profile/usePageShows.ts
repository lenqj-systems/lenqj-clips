import { useCallback } from 'react'
import type { Topic } from '../../data/adapter'
import { useAdapter, useResource } from '../../data/hooks'
import type { PageSettings } from '../../domain/sharing'

const SHARING: readonly Topic[] = ['sharing']

export type PageShows = Pick<PageSettings, 'showStats' | 'showTrust'>

/** What the player chose their page shows, on /settings/sharing. Asked only on their own page, signed in. */
export function usePageShows(own: boolean) {
  const adapter = useAdapter()
  const load = useCallback(
    (): Promise<PageShows | undefined> =>
      own
        ? adapter.sharing.getSettings().then(({ page }) => ({ showStats: page.showStats, showTrust: page.showTrust }))
        : Promise.resolve(undefined),
    [adapter, own],
  )
  return useResource(load, SHARING)
}
