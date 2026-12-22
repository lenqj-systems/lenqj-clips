import { useCallback } from 'react'
import type { DownloadResult } from '../domain/types'
import { useNotice } from '../ui/notice'
import { useFailed } from './useFailed'

/** Saves a file once its address comes. True when it did; if not, the player hears why. */
export function useDownload() {
  const notice = useNotice()
  const failed = useFailed()
  return useCallback(
    (asked: Promise<DownloadResult>, otherwise = 'The download didn’t start. Try again.'): Promise<boolean> =>
      asked.then(
        (result) => {
          if (result.kind === 'ready') save(result.url)
          else notice('Sample content: no file to download.')
          return true
        },
        (error: unknown) => {
          failed(otherwise)(error)
          return false
        },
      ),
    [notice, failed],
  )
}

function save(url: string) {
  const link = document.createElement('a')
  link.href = url
  link.download = ''
  link.click()
}
