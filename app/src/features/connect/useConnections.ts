import { useCallback } from 'react'
import type { Topic } from '../../data/adapter'
import { useAdapter, useResource } from '../../data/hooks'

const CONNECTIONS: readonly Topic[] = ['connections', 'session']

/** Where the player's matches come in from, kept up to date. */
export function useConnections() {
  const adapter = useAdapter()
  const load = useCallback(() => adapter.connections.getConnections(), [adapter])
  return useResource(load, CONNECTIONS)
}
