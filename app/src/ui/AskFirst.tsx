import { useEffect, useId, useRef, type ReactNode } from 'react'
import styles from './AskFirst.module.css'
import { Button } from './Button'
import { cx } from './cx'

interface AskFirstProps {
  /** "Delete this montage?" */
  question: string
  /** What else comes of it. */
  detail?: ReactNode
  /** Goes on: "Delete". */
  yes: string
  /** Changes nothing: "Keep it". */
  no: string
  onYes: () => void
  onNo: () => void
  className?: string | undefined
}

/**
 * Asks before something that cannot be taken back, in the place of the button that was pressed. It takes
 * the focus, as that button is gone; Escape says no.
 */
export function AskFirst({ question, detail, yes, no, onYes, onNo, className }: AskFirstProps) {
  const box = useRef<HTMLDivElement>(null)
  const questionId = useId()
  useEffect(() => box.current?.focus({ preventScroll: true }), [])
  return (
    <div
      ref={box}
      role="group"
      aria-labelledby={questionId}
      tabIndex={-1}
      className={cx(styles.ask, className)}
      onKeyDown={(event) => {
        if (event.key !== 'Escape') return
        event.stopPropagation()
        onNo()
      }}
    >
      <div className={styles.words}>
        <p id={questionId} className={styles.question}>
          {question}
        </p>
        {detail && <p className={styles.detail}>{detail}</p>}
      </div>
      <div className={styles.buttons}>
        <Button variant="next" onClick={onYes}>
          {yes}
        </Button>
        <Button onClick={onNo}>{no}</Button>
      </div>
    </div>
  )
}
