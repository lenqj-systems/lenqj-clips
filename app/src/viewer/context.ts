import { createContext, useContext } from 'react'
import type { ViewerItem } from './types'

export interface ViewerControls {
  /** Opens the viewer on `items[index]`; the arrows move through the rest. */
  open: (items: readonly ViewerItem[], index: number) => void
}

export const ViewerContext = createContext<ViewerControls | null>(null)

export function useViewer(): ViewerControls {
  const controls = useContext(ViewerContext)
  if (!controls) throw new Error('useViewer needs a ViewerProvider above it.')
  return controls
}
