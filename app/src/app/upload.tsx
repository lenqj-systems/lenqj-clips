import { createContext, useCallback, useContext, useMemo, useRef, type ReactNode } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { demoFileAccept } from '../config/games'
import { useAdapter } from '../data/hooks'
import { isRefused } from '../data/refused'
import { useFailed } from '../parts/useFailed'
import { pathTo } from './features'

interface UploadState {
  /** Opens the file picker. */
  pick: () => void
  /** Sends dropped or picked files, and shows them in My plays. */
  upload: (files: FileList | readonly File[]) => void
}

const UploadContext = createContext<UploadState | null>(null)

/** One way in for demos, wherever the player starts it: the header, the homepage, the drop zone. */
export function UploadProvider({ children }: { children: ReactNode }) {
  const adapter = useAdapter()
  const navigate = useNavigate()
  const location = useLocation()
  const failed = useFailed()
  const input = useRef<HTMLInputElement>(null)

  const upload = useCallback(
    (files: FileList | readonly File[]) => {
      const list = Array.from(files)
      if (!list.length) return
      const plays = pathTo('plays')
      if (plays && location.pathname !== plays) navigate(plays)
      void inOrder(list, adapter.uploadDemo, failed('That demo didn’t upload. Try again.'))
    },
    [adapter, failed, location.pathname, navigate],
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

/** Starts the uploads in the order the files were picked. */
async function inOrder(files: readonly File[], start: (file: File) => Promise<unknown>, failed: (error: unknown) => void) {
  for (const file of files) {
    try {
      await start(file)
    } catch (error) {
      failed(error)
      // Too big is about that file alone. Anything else would stop the next one too.
      if (!isRefused(error, 'demo-too-big')) return
    }
  }
}

// eslint-disable-next-line react-refresh/only-export-components
export function useUpload(): UploadState {
  const state = useContext(UploadContext)
  if (!state) throw new Error('useUpload needs an UploadProvider above it.')
  return state
}
