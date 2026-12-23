import { useEffect, useRef, type KeyboardEvent } from 'react'
import { Slot } from '../app/Slot'
import { useShare } from '../data/hooks'
import type { DownloadTarget } from '../domain/types'
import { DownloadButton } from '../parts/DownloadButton'
import { FollowButton } from '../parts/FollowButton'
import { PostButton } from '../parts/PostButton'
import { usePosted } from '../parts/usePosted'
import { VideoStage } from '../parts/VideoStage'
import { IconButton } from '../ui/Button'
import { cx } from '../ui/cx'
import { Facts } from '../ui/Facts'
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
      <div className={cx(styles.layout, many && styles.many)}>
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
          <Facts facts={item.facts} className={styles.facts} />
          <Actions item={item} />
        </div>
      </div>
    </dialog>
  )
}

/** The video plays as it opens. */
function Stage({ item }: { item: ViewerItem }) {
  const { actions, band } = item
  return (
    <VideoStage
      video={item.video}
      picture={item.picture}
      durationSec={item.durationSec}
      band={{ ...band, title: item.title, as: 'h2' }}
      autoPlay
      viewOf={actions.kind === 'community' ? actions.clipId : undefined}
      className={styles.stage}
    />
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
      <DownloadButton target={actions.download} video={item.video} align="end" />
      <Post target={actions.download} />
      <Slot name="videoActions" props={{ item, target: actions.download }} />
    </div>
  )
}

/** The item stays as it was when the viewer opened, so whether it is posted is asked for here. */
function Post({ target }: { target: DownloadTarget }) {
  const share = useShare(target)
  const [posted, toggle] = usePosted(target, share.data?.posted ?? false)
  return <PostButton posted={posted} onToggle={toggle} short={usePhone()} />
}
