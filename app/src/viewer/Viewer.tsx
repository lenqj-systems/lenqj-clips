import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react'
import { Slot } from '../app/Slot'
import { duration } from '../domain/format'
import { DownloadButton } from '../parts/DownloadButton'
import { FollowButton } from '../parts/FollowButton'
import { PostButton } from '../parts/PostButton'
import { usePosted } from '../parts/usePosted'
import { IconButton } from '../ui/Button'
import { cx } from '../ui/cx'
import { Icon } from '../ui/Icon'
import { LowerThird } from '../ui/LowerThird'
import { Picture } from '../ui/Picture'
import { Pill } from '../ui/Pill'
import { usePhone } from '../ui/useMediaQuery'
import type { ViewerItem } from './types'
import styles from './Viewer.module.css'

interface ViewerProps {
  items: readonly ViewerItem[]
  index: number
  onMove: (step: number) => void
  onClose: () => void
}

export function Viewer({ items, index, onMove, onClose }: ViewerProps) {
  const dialog = useRef<HTMLDialogElement>(null)
  const item = items[index]
  const many = items.length > 1

  useEffect(() => {
    const node = dialog.current
    if (node && !node.open) node.showModal()
    return () => {
      if (node?.open) node.close()
    }
  }, [])

  if (!item) return null

  const onKeyDown = (event: KeyboardEvent<HTMLDialogElement>) => {
    if (!many || event.defaultPrevented) return
    if ((event.target as HTMLElement).closest('[role="menu"]')) return
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault()
      onMove(event.key === 'ArrowLeft' ? -1 : 1)
    }
  }

  const previous = <IconButton icon="back" label="Previous" onClick={() => onMove(-1)} />
  const next = <IconButton icon="next" label="Next" onClick={() => onMove(1)} />

  return (
    <dialog
      ref={dialog}
      aria-label={item.title}
      className={styles.viewer}
      onKeyDown={onKeyDown}
      onCancel={(event) => {
        event.preventDefault()
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div className={styles.layout}>
        <div className={styles.top}>
          <span className={cx(styles.counter, 'num')}>{many ? `${index + 1} of ${items.length}` : ''}</span>
          <IconButton icon="x" label="Close" onClick={onClose} />
        </div>
        <div className={styles.middle}>
          {many && <span className={styles.wide}>{previous}</span>}
          <div className={styles.center} style={many ? undefined : { gridColumn: '1 / -1' }}>
            <Stage key={item.key} item={item} />
            {many && (
              <div className={styles.side}>
                {previous}
                {next}
              </div>
            )}
          </div>
          {many && <span className={styles.wide}>{next}</span>}
        </div>
        <div className={styles.info}>
          <p className={styles.line}>{item.line}</p>
          <Actions item={item} />
        </div>
      </div>
    </dialog>
  )
}

const TICK_MS = 100

/** The video. Sample content has no video yet: the frame stands in, and the line under it runs for the clip's length. */
function Stage({ item }: { item: ViewerItem }) {
  const phone = usePhone()
  const [playing, setPlaying] = useState(true)
  const [elapsed, setElapsed] = useState(0)
  const length = item.durationSec
  const ended = elapsed >= length
  const running = playing && !ended

  useEffect(() => {
    if (!running) return
    const timer = window.setInterval(() => setElapsed((was) => Math.min(length, was + TICK_MS / 1000)), TICK_MS)
    return () => window.clearInterval(timer)
  }, [running, length])

  const toggle = () => {
    if (ended) {
      setElapsed(0)
      setPlaying(true)
    } else setPlaying((was) => !was)
  }

  return (
    <div className={styles.stage} data-playing={running} style={{ '--length': `${length}s` } as CSSProperties}>
      <span className={styles.zoom}>
        <Picture picture={item.picture} alt="" eager />
      </span>
      <button type="button" className={styles.surface} aria-label={running ? 'Pause' : 'Play'} onClick={toggle} />
      {!running && (
        <span aria-hidden="true" className={styles.play}>
          <Icon name="play" size={22} />
        </span>
      )}
      <LowerThird
        name={item.band.name}
        avatar={item.band.avatar}
        title={item.title}
        meta={item.band.meta}
        size={phone ? 'md' : 'lg'}
        as="h2"
        className={styles.band}
      />
      <Pill numeric className={styles.duration}>
        {duration(length)}
      </Pill>
      <span aria-hidden="true" className={styles.progress}>
        <span className={styles.bar} style={{ transform: `scaleX(${Math.min(1, elapsed / length)})` }} />
      </span>
    </div>
  )
}

function Actions({ item }: { item: ViewerItem }) {
  const { actions } = item
  if (actions.kind === 'community') {
    return (
      <div className={styles.actions}>
        <FollowButton creator={actions.creator} size="md" />
        <Slot name="clipActions" props={{ item, creator: actions.creator }} />
      </div>
    )
  }
  if (actions.kind === 'watch') {
    return (
      <div className={styles.actions}>
        <Slot name="watchActions" props={{ item }} />
      </div>
    )
  }
  return (
    <div className={styles.actions}>
      <DownloadButton target={actions.download} align="end" />
      {actions.montage && <MontagePost id={actions.montage.id} posted={actions.montage.posted} />}
      <Slot name="videoActions" props={{ item, target: actions.download }} />
    </div>
  )
}

function MontagePost({ id, posted }: { id: string; posted: boolean }) {
  const [isPosted, toggle] = usePosted(id, posted)
  return <PostButton posted={isPosted} onToggle={toggle} />
}
