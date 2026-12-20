import { createContext, useCallback, useContext, useMemo, useRef, type ReactNode } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { demoFileAccept } from '../config/games'
import { useAdapter } from '../data/hooks'
import { pathTo } from './features'

interface UploadState {
  /** Opens the file picker. */
  pick: () => void
  /** Sends dropped or picked files, then shows them in My plays. */
  upload: (files: FileList | readonly File[]) => void
}

const UploadContext = createContext<UploadState | null>(null)

/** One way in for demos, wherever the player starts it: the header, the homepage, the drop zone. */
export function UploadProvider({ children }: { children: ReactNode }) {
  const adapter = useAdapter()
  const navigate = useNavigate()
  const location = useLocation()
  const input = useRef<HTMLInputElement>(null)

  const upload = useCallback(
    (files: FileList | readonly File[]) => {
      const list = Array.from(files)
      if (!list.length) return
      for (const file of list) void adapter.uploadDemo(file)
      const plays = pathTo('plays')
      if (plays && location.pathname !== plays) navigate(plays)
    },
    [adapter, location.pathname, navigate],
  )

  const value = useMemo<UploadState>(() => ({ pick: () => input.current?.click(), upload }), [upload])

  return (
    <UploadContext value={value}>
      {children}
      <input
        ref={input}
        type="file"
        accept={demoFileAccept()}
        multiple
        hidden
        tabIndex={-1}
        aria-hidden="true"
        onChange={(event) => {
          if (event.target.files) upload(event.target.files)
          event.target.value = ''
        }}
      />
    </UploadContext>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useUpload(): UploadState {
  const state = useContext(UploadContext)
  if (!state) throw new Error('useUpload needs an UploadProvider above it.')
  return state
}
