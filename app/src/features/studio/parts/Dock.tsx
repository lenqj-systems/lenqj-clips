import type { ReactNode } from 'react'
import styles from './parts.module.css'

/** On a phone, the next step stays at the bottom of the screen, above the tab bar. */
export function Dock({ label, children }: { label: string; children: ReactNode }) {
  return (
    <>
      <div aria-hidden="true" className={styles.dockSpace} />
      <section aria-label={label} className={styles.dock}>
        {children}
      </section>
    </>
  )
}
