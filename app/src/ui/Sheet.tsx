import { useEffect, useId, useRef, type ReactNode } from 'react'
import { cx } from './cx'
import styles from './Sheet.module.css'

interface SheetProps {
  open: boolean
  onClose: () => void
  /** The heading; it also names the panel for screen readers. Text, or text with a quiet part. */
  title: ReactNode
  /** Beside the title, at the far end: what empties or closes what is in the panel. */
  aside?: ReactNode
  children: ReactNode
}

/** A panel that rises from the bottom of a phone screen: menus, choices. Escape or a tap outside closes it. */
export function Sheet({ open, onClose, title, aside, children }: SheetProps) {
  const dialog = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  useEffect(() => {
    const node = dialog.current
    if (!node) return
    if (open && !node.open) node.showModal()
    if (!open && node.open) node.close()
  }, [open])

  return (
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      className={styles.sheet}
      onCancel={(event) => {
        // Escape closes this sheet only, not a dialog it was opened from.
        event.preventDefault()
        event.stopPropagation()
        onClose()
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      {open && (
        <>
          <div aria-hidden="true" className={styles.handle} />
          <div className={cx(styles.head, aside !== undefined && styles.withAside)}>
            <h2 id={titleId} className="t-title-sm">
              {title}
            </h2>
            {aside}
          </div>
          {children}
        </>
      )}
    </dialog>
  )
}
