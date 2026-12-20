import { useCallback, useContext, useEffect, useState } from 'react'
import type { TrendingPeriod } from '../domain/types'
import type { DataAdapter, Topic } from './adapter'
import { AdapterContext } from './context'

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
}

/**
 * Loads `load()` and loads it again whenever one of `topics` changes on the server.
 * `load` must be stable (useCallback) and `topics` a constant, or it reloads on every render.
 */
export function useResource<T>(load: () => Promise<T>, topics: readonly Topic[]): Resource<T> {
  const adapter = useAdapter()
  const [state, setState] = useState<Resource<T>>({ data: undefined, error: undefined, loading: true })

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
  }, [adapter, load, topics])

  return state
}

const SESSION: readonly Topic[] = ['session']
const COMMUNITY: readonly Topic[] = ['community', 'session']
const LIBRARY: readonly Topic[] = ['library', 'session']
const DEMOS: readonly Topic[] = ['demos', 'session']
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

export function useDemos() {
  const adapter = useAdapter()
  const load = useCallback(() => adapter.getDemos(), [adapter])
  return useResource(load, DEMOS)
}

/** For data that never changes while the page is open. */
export function useOnce<T>(load: () => Promise<T>) {
  return useResource(load, NONE)
}
