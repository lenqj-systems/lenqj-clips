import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { NoticeContext } from './notice'
import styles from './Notice.module.css'

const SHOWN_MS = 4000

export function NoticeProvider({ children }: { children: ReactNode }) {
  const [notice, setNotice] = useState<{ id: number; text: string } | null>(null)

  const show = useCallback((text: string) => setNotice((was) => ({ id: (was?.id ?? 0) + 1, text })), [])

  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => setNotice(null), SHOWN_MS)
    return () => window.clearTimeout(timer)
  }, [notice])

  return (
    <NoticeContext value={show}>
      {children}
      <div role="status" aria-live="polite" className={styles.region}>
        {notice && (
          <p key={notice.id} className={styles.notice}>
            {notice.text}
          </p>
        )}
      </div>
    </NoticeContext>
  )
}
