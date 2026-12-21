import { pathTo } from '../../../app/features'
import { useAdapter } from '../../../data/hooks'
import { dayMonth } from '../../../domain/plan'
import type { VideoRef } from '../../../domain/studio'
import { Button, ButtonLink } from '../../../ui/Button'
import { Icon } from '../../../ui/Icon'
import { useNotice } from '../../../ui/notice'
import styles from './parts.module.css'

interface LimitPanelProps {
  videoRef: VideoRef
  /** ISO date the month's videos come back. */
  nextFree: string
  /** Saved to be made on that date. */
  later: boolean
}

/** No free videos left: Premium, or make it when the next month's come. */
export function LimitPanel({ videoRef, nextFree, later }: LimitPanelProps) {
  const adapter = useAdapter()
  const notice = useNotice()
  const day = dayMonth(nextFree)
  const premium = pathTo('premium')
  const setLater = (value: boolean) =>
    adapter.studio.setMakeLater(videoRef, value).catch(() => notice('That didn’t save. Try again.'))

  if (later) {
    return (
      <div className={styles.saved} role="status">
        <Icon name="check" size={18} />
        <span className={styles.savedText}>
          <span>Saved for {day}</span>
          <span>We’ll make it then.</span>
        </span>
        <Button variant="tonal" size="sm" onClick={() => void setLater(false)}>
          Undo
        </Button>
      </div>
    )
  }

  return (
    <div className={styles.limit} role="group" aria-label="No free videos left">
      <p className={styles.limitText}>
        <strong>No free videos left.</strong> Your next one comes on {day}.
      </p>
      {premium && (
        <ButtonLink to={premium} variant="next" size="lg" block>
          Get Premium
        </ButtonLink>
      )}
      <Button variant="tonal" block onClick={() => void setLater(true)}>
        Make it on {day}
      </Button>
    </div>
  )
}
