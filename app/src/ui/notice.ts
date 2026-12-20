import { createContext, useContext } from 'react'

export type ShowNotice = (text: string) => void

export const NoticeContext = createContext<ShowNotice | null>(null)

/** Shows one short line at the bottom of the screen for a few seconds. */
export function useNotice(): ShowNotice {
  const show = useContext(NoticeContext)
  if (!show) throw new Error('useNotice needs a NoticeProvider above it.')
  return show
}
