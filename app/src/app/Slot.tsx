import { createElement, Suspense } from 'react'
import { features } from './features'
import type { SlotName, SlotProps } from './slots'

/** Shows what every area adds at this place, in the order of the page list. */
export function Slot<K extends SlotName>({ name, props }: { name: K; props: SlotProps[K] }) {
  const parts = features.list().flatMap((feature) => {
    const Part = feature.slots?.[name]
    return Part ? [createElement(Part, { key: feature.id, ...props })] : []
  })
  if (!parts.length) return null
  return <Suspense fallback={null}>{parts}</Suspense>
}
