import { useCallback } from 'react'
import type { Topic } from '../../data/adapter'
import { useAdapter, useResource } from '../../data/hooks'

const PLAN: readonly Topic[] = ['plan', 'session']

export function usePlan() {
  const adapter = useAdapter()
  const load = useCallback(() => adapter.plan.getPlan(), [adapter])
  return useResource(load, PLAN)
}
