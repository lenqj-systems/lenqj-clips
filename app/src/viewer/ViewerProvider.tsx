import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { ViewerContext, type ViewerControls } from './context'
import type { ViewerItem } from './types'
import { Viewer } from './Viewer'

const PARAM = 'view'

/**
 * Opens videos over any page. The open video is in the address (?view=play:vtg-17), so the
 * browser's Back closes it and a phone's back gesture does what people expect.
 */
export function ViewerProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<readonly ViewerItem[]>([])
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const location = useLocation()
  const viewing = params.get(PARAM)
  const index = viewing ? items.findIndex((item) => item.key === viewing) : -1

  const show = useCallback(
    (key: string | null, how: { replace: boolean }) => {
      setParams(
        (current) => {
          const next = new URLSearchParams(current)
          if (key) next.set(PARAM, key)
          else next.delete(PARAM)
          return next
        },
        { replace: how.replace, preventScrollReset: true, state: key && !how.replace ? { viewer: true } : location.state },
      )
    },
    [setParams, location.state],
  )

  const controls = useMemo<ViewerControls>(
    () => ({
      open: (list, at) => {
        const item = list[at]
        if (!item) return
        setItems(list)
        show(item.key, { replace: Boolean(viewing) })
      },
    }),
    [show, viewing],
  )

  // An address with ?view= that names nothing open (a reload, a shared link) drops it.
  useEffect(() => {
    if (viewing && index < 0) show(null, { replace: true })
  }, [viewing, index, show])

  const move = (step: number) => {
    const next = items[(index + step + items.length) % items.length]
    if (next) show(next.key, { replace: true })
  }

  const close = () => {
    if ((location.state as { viewer?: boolean } | null)?.viewer) navigate(-1)
    else show(null, { replace: true })
  }

  return (
    <ViewerContext value={controls}>
      {children}
      {index >= 0 && <Viewer items={items} index={index} onMove={move} onClose={close} />}
    </ViewerContext>
  )
}
