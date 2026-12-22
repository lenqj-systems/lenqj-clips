import { useCallback, useState } from 'react'

/**
 * One of a few options, remembered by this browser between visits. The first one is the default;
 * without storage the choice lasts as long as the page.
 */
export function useRemembered<T extends string>(key: string, options: readonly [T, ...T[]]) {
  const [value, setValue] = useState<T>(() => options.find((option) => option === read(key)) ?? options[0])
  const choose = useCallback(
    (next: T) => {
      setValue(next)
      try {
        window.localStorage.setItem(key, next)
      } catch {
        // Remembering is a nicety.
      }
    },
    [key],
  )
  return [value, choose] as const
}

function read(key: string): string | null {
  try {
    return window.localStorage.getItem(key)
  } catch {
    return null
  }
}
