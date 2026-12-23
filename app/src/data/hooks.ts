import { useCallback, useContext, useEffect, useState } from 'react'
import type { DownloadTarget, TrendingPeriod } from '../domain/types'
import type { DataAdapter, Topic } from './adapter'
import { AdapterContext } from './context'
import { useWaiting } from './waiting'

export function useAdapter(): DataAdapter {
  const adapter = useContext(AdapterContext)
  if (!adapter) throw new Error('useAdapter needs a DataProvider above it.')
  return adapter
}

export interface Resource<T> {
  data: T | undefined
  error: unknown
  /** True until the first answer arrives. Later refreshes keep the last answer on screen. */
  loading: boolean
  /** Asks again, after an error. */
  retry: () => void
}

/**
 * Loads `load()` and loads it again whenever one of `topics` changes on the server.
 * `load` must be stable (useCallback) and `topics` a constant, or it reloads on every render.
 */
export function useResource<T>(load: () => Promise<T>, topics: readonly Topic[]): Resource<T> {
  const adapter = useAdapter()
  const [state, setState] = useState<Omit<Resource<T>, 'retry'>>({ data: undefined, error: undefined, loading: true })
  const [asked, setAsked] = useState(0)
  useWaiting(state.loading)
  const retry = useCallback(() => {
    // With nothing on screen but the error, it goes away while the answer is on its way.
    setState((was) => (was.data === undefined ? { data: undefined, error: undefined, loading: true } : was))
    setAsked((times) => times + 1)
  }, [])

  useEffect(() => {
    let alive = true
    let latest = 0
    const run = () => {
      const call = ++latest
      load().then(
        (data) => {
          if (alive && call === latest) setState({ data, error: undefined, loading: false })
        },
        (error: unknown) => {
          if (alive && call === latest) setState((prev) => ({ data: prev.data, error, loading: false }))
        },
      )
    }
    run()
    const stops = topics.map((topic) => adapter.subscribe(topic, run))
    return () => {
      alive = false
      stops.forEach((stop) => stop())
    }
  }, [adapter, load, topics, asked])

  return { ...state, retry }
}

/** What a page's answers are doing, as one: on their way while any is, failed when any is and has nothing to show. */
export function together(...answers: readonly Resource<unknown>[]): Omit<Resource<unknown>, 'data'> {
  const failed = answers.filter((answer) => answer.error !== undefined && answer.data === undefined)
  return {
    loading: answers.some((answer) => answer.loading),
    error: failed[0]?.error,
    retry: () => failed.forEach((answer) => answer.retry()),
  }
}

const SESSION: readonly Topic[] = ['session']
const COMMUNITY: readonly Topic[] = ['community', 'session']
const LIBRARY: readonly Topic[] = ['library', 'session']
const DEMOS: readonly Topic[] = ['demos', 'session']
const SHARING: readonly Topic[] = ['sharing', 'session']
const NONE: readonly Topic[] = []

export function useSession() {
  const adapter = useAdapter()
  const load = useCallback(() => adapter.getSession(), [adapter])
  return useResource(load, SESSION)
}

export function useShowcase() {
  const adapter = useAdapter()
  const load = useCallback(() => adapter.getShowcase(), [adapter])
  return useResource(load, LIBRARY)
}

export function useCommunity(period: TrendingPeriod) {
  const adapter = useAdapter()
  const load = useCallback(() => adapter.getCommunity(period), [adapter, period])
  return useResource(load, COMMUNITY)
}

export function useLibrary() {
  const adapter = useAdapter()
  const load = useCallback(() => adapter.getLibrary(), [adapter])
  return useResource(load, LIBRARY)
}

/** Whether one of the player's videos is public, and where it stands on each site. */
export function useShare(target: DownloadTarget) {
  const adapter = useAdapter()
  const { kind, id } = target
  const load = useCallback(() => adapter.sharing.getShare({ kind, id }), [adapter, kind, id])
  return useResource(load, SHARING)
}

export function useDemos() {
  const adapter = useAdapter()
  const load = useCallback(() => adapter.getDemos(), [adapter])
  return useResource(load, DEMOS)
}

/** For data that never changes while the page is open. */
export function useOnce<T>(load: () => Promise<T>) {
  return useResource(load, NONE)
}
